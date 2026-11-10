<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Services\Payments\KhqrPaymentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    public function index(Request $request)
    {
        $query = Payment::with('sale:sale_id,invoice_number,sale_date,total_amount,currency');
        if ($request->filled('method')) $query->where('payment_method', $request->query('method'));
        if ($request->filled('status')) {
            $status = $request->query('status');
            $status === 'completed'
                ? $query->whereIn('payment_status', ['completed', 'paid'])
                : $query->where('payment_status', $status);
        }
        if ($request->filled('from')) $query->whereDate('payment_date', '>=', $request->query('from'));
        if ($request->filled('to')) $query->whereDate('payment_date', '<=', $request->query('to'));
        return response()->json($query->orderByDesc('payment_date')->paginate(min(100, max(1, (int) $request->query('per_page', 50)))));
    }

    public function verify(Request $request, int $id, KhqrPaymentService $khqr)
    {
        $payment = Payment::with('sale')->findOrFail($id);
        $this->authorizePayment($request, $payment);
        if ($payment->payment_method !== 'khqr') {
            abort(409, 'Only KHQR payments can be verified through Bakong.');
        }

        if (in_array($payment->payment_status, ['paid', 'completed', 'duplicate_paid', 'mismatch'], true)) {
            return $this->paymentResponse($payment->fresh(['sale']), $payment->payment_status);
        }

        $result = $khqr->checkTransaction($payment);
        if ($result['result'] === 'pending') {
            $payment = DB::transaction(function () use ($id) {
                $payment = Payment::whereKey($id)->lockForUpdate()->firstOrFail();
                if ($payment->payment_status === 'pending' && $payment->expires_at && $payment->expires_at->isPast()) {
                    $payment->payment_status = 'expired';
                    $payment->save();
                }
                return $payment;
            });
            return $this->paymentResponse($payment->fresh(['sale']), $payment->payment_status);
        }

        if ($result['result'] === 'failed') {
            $payment = DB::transaction(function () use ($id) {
                $payment = Payment::whereKey($id)->lockForUpdate()->firstOrFail();
                if ($payment->payment_status === 'pending') {
                    $payment->payment_status = 'failed';
                    $payment->save();
                }
                return $payment;
            });
            return $this->paymentResponse($payment->fresh(['sale']), $payment->payment_status);
        }

        $transaction = $result['data'];
        $hash = is_array($transaction) ? (string) ($transaction['hash'] ?? '') : '';
        if (! is_array($transaction) || ! preg_match('/^[a-f0-9]{64}$/i', $hash)) {
            abort(502, 'Bakong returned transaction details that could not be verified.');
        }

        $payment = DB::transaction(function () use ($id, $transaction, $hash, $khqr) {
            $payment = Payment::whereKey($id)->lockForUpdate()->firstOrFail();
            if ($payment->payment_status === 'paid' || $payment->payment_status === 'duplicate_paid') {
                return $payment;
            }

            $sale = Sale::whereKey($payment->sale_id)->lockForUpdate()->firstOrFail();
            if (! $khqr->transactionMatches($payment, $transaction)) {
                $payment->payment_status = 'mismatch';
                $payment->provider_reference = $hash;
                $payment->save();
                return $payment;
            }

            $duplicate = Payment::where('provider_reference', $hash)
                ->where('payment_id', '<>', $payment->payment_id)
                ->exists();
            $anotherPaidAttempt = $sale->payments()
                ->where('payment_id', '<>', $payment->payment_id)
                ->whereIn('payment_status', ['paid', 'duplicate_paid'])
                ->exists();
            if ($duplicate || $anotherPaidAttempt || $sale->status !== 'pending') {
                $payment->payment_status = 'duplicate_paid';
                $payment->provider_reference = $hash;
                $payment->paid_at = now();
                $payment->payment_date = now();
                $payment->save();
                return $payment;
            }

            $items = $sale->items()->orderBy('product_id')->lockForUpdate()->get();
            $productIds = $items->pluck('product_id')->unique()->sort()->values();
            $products = Product::whereIn('product_id', $productIds)->orderBy('product_id')->lockForUpdate()->get()->keyBy('product_id');
            $hasStockConflict = $items->contains(function ($item) use ($products) {
                return ! $products->has($item->product_id)
                    || (float) $products[$item->product_id]->stock_quantity < (float) $item->quantity;
            });

            $payment->payment_status = 'paid';
            $payment->provider_reference = $hash;
            $payment->paid_at = now();
            $payment->payment_date = now();
            $payment->save();

            if ($hasStockConflict) {
                $sale->status = 'payment_review';
                $sale->save();
                return $payment;
            }

            foreach ($items as $item) {
                $product = $products[$item->product_id];
                $product->stock_quantity = round((float) $product->stock_quantity - (float) $item->quantity, 3);
                $product->save();
                StockMovement::create([
                    'product_id' => $product->product_id,
                    'user_id' => $sale->user_id,
                    'movement_type' => 'sale_out',
                    'quantity' => $item->quantity,
                    'reference_type' => 'sale',
                    'reference_id' => $sale->sale_id,
                    'note' => 'Sale '.$sale->invoice_number,
                ]);
            }

            $sale->status = 'completed';
            $sale->save();
            $sale->payments()->where('payment_id', '<>', $payment->payment_id)
                ->where('payment_status', 'pending')->update(['payment_status' => 'cancelled']);

            return $payment;
        });

        $payment = $payment->fresh(['sale']);
        return $this->paymentResponse($payment, $payment->payment_status);
    }

    public function retry(Request $request, int $id, KhqrPaymentService $khqr)
    {
        $khqr->ensureConfigured();
        $payment = Payment::with('sale')->findOrFail($id);
        $this->authorizePayment($request, $payment);
        if ($payment->payment_method !== 'khqr') {
            abort(409, 'Only KHQR payments can be retried.');
        }

        $newPayment = DB::transaction(function () use ($id, $khqr) {
            $previous = Payment::whereKey($id)->lockForUpdate()->firstOrFail();
            $sale = Sale::whereKey($previous->sale_id)->lockForUpdate()->firstOrFail();
            $pending = $sale->payments()->where('payment_status', 'pending')->latest('payment_id')->first();
            if ($pending && $pending->expires_at && $pending->expires_at->isFuture()) {
                return $pending;
            }
            if (! in_array($previous->payment_status, ['failed', 'expired'], true) || $sale->status !== 'pending') {
                abort(409, 'This KHQR payment is not ready to retry.');
            }

            $payment = $sale->payments()->create([
                'payment_method' => 'khqr',
                'amount' => $previous->amount,
                'currency' => $previous->currency,
                'exchange_rate' => $previous->exchange_rate,
                'payment_status' => 'pending',
                'payment_date' => now(),
            ]);
            $qr = $khqr->createDynamicQr($sale, $payment);
            $payment->forceFill([
                'transaction_reference' => $qr['md5'],
                'qr_payload' => $qr['payload'],
                'expires_at' => $qr['expires_at'],
            ])->save();

            return $payment;
        });

        return response()->json([
            'status' => $newPayment->payment_status,
            'payment' => $this->paymentDetails($newPayment),
            'data' => $newPayment->sale()->with(['items.product', 'customer', 'user:user_id,full_name', 'payments'])->first(),
        ], 201);
    }

    public function cancel(Request $request, int $id, KhqrPaymentService $khqr)
    {
        $payment = Payment::with('sale')->findOrFail($id);
        $this->authorizePayment($request, $payment);
        if ($payment->payment_method !== 'khqr') {
            abort(409, 'Only KHQR payments can be cancelled here.');
        }
        if ($payment->payment_status === 'pending') {
            $verification = $this->verify($request, $id, $khqr);
            if (($verification->getData(true)['status'] ?? null) !== 'pending') {
                return $verification;
            }
        }

        $payment = DB::transaction(function () use ($id) {
            $payment = Payment::whereKey($id)->lockForUpdate()->firstOrFail();
            if ($payment->payment_status === 'pending') {
                $payment->payment_status = 'cancelled';
                $payment->save();
                $sale = Sale::whereKey($payment->sale_id)->lockForUpdate()->firstOrFail();
                if (! $sale->payments()->where('payment_status', 'pending')->exists()) {
                    $sale->status = 'cancelled';
                    $sale->save();
                }
            }
            return $payment;
        });

        return $this->paymentResponse($payment->fresh(['sale']), $payment->payment_status);
    }

    private function authorizePayment(Request $request, Payment $payment): void
    {
        if (strtolower((string) $request->user()->role?->role_name) === 'cashier'
            && (int) $payment->sale?->user_id !== (int) $request->user()->user_id) {
            abort(403, 'You may only manage your own KHQR payments.');
        }
    }

    private function paymentResponse(Payment $payment, string $status)
    {
        return response()->json([
            'status' => $status,
            'payment' => $this->paymentDetails($payment),
            'data' => $payment->sale()->with(['items.product', 'customer', 'user:user_id,full_name', 'payments'])->first(),
        ]);
    }

    private function paymentDetails(Payment $payment): array
    {
        return [
            'payment_id' => $payment->payment_id,
            'payment_status' => $payment->payment_status,
            'amount' => $payment->amount,
            'currency' => $payment->currency,
            'qr_payload' => $payment->qr_payload,
            'expires_at' => $payment->expires_at?->toIso8601String(),
            'invoice_number' => $payment->sale?->invoice_number,
        ];
    }
}
