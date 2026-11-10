<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Services\Payments\KhqrPaymentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpKernel\Exception\HttpException;

class SaleController extends Controller
{
    public function index(Request $request)
    {
        $query = Sale::with(['customer:customer_id,customer_name', 'user:user_id,full_name'])
            ->withCount('items');
        if ($request->filled('search')) {
            $term = '%'.trim((string) $request->query('search')).'%';
            $query->where(fn ($builder) => $builder->where('invoice_number', 'like', $term)->orWhereHas('customer', fn ($customer) => $customer->where('customer_name', 'like', $term)));
        }
        if ($request->filled('from')) $query->whereDate('sale_date', '>=', $request->query('from'));
        if ($request->filled('to')) $query->whereDate('sale_date', '<=', $request->query('to'));
        if ($request->filled('cashier_id')) $query->where('user_id', $request->integer('cashier_id'));
        if ($request->filled('payment_method')) $query->whereHas('payments', fn ($payment) => $payment->where('payment_method', $request->query('payment_method')));
        if (strtolower((string) $request->user()->role?->role_name) === 'cashier') $query->where('user_id', $request->user()->user_id);
        return response()->json($query->orderByDesc('sale_date')->paginate(min(100, max(1, (int) $request->query('per_page', 20)))));
    }

    public function show(Request $request, int $id)
    {
        $sale = Sale::with(['customer', 'user:user_id,full_name', 'items.product', 'payments'])->findOrFail($id);
        if (strtolower((string) $request->user()->role?->role_name) === 'cashier' && (int) $sale->user_id !== (int) $request->user()->user_id) {
            abort(403, 'You may only view your own sales.');
        }
        return response()->json(['data' => $sale]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,customer_id'],
            'currency' => ['required', Rule::in(['USD', 'KHR'])],
            'exchange_rate' => ['required', 'numeric', 'gt:0', 'max:1000000'],
            'discount' => ['nullable', 'numeric', 'min:0', 'max:9999999999'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:1'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'distinct', 'exists:products,product_id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:1000000'],
            'payments' => ['required', 'array', 'min:1', 'max:5'],
            'payments.*.payment_method' => ['required', Rule::in(['cash', 'card', 'bank_transfer', 'other'])],
            'payments.*.amount' => ['required', 'numeric', 'gt:0', 'max:9999999999'],
            'payments.*.currency' => ['required', Rule::in(['USD', 'KHR'])],
            'payments.*.transaction_reference' => ['nullable', 'string', 'max:150'],
            'payments.*.terminal_approved' => ['sometimes', 'boolean'],
        ]);

        foreach ($data['payments'] as $payment) {
            if ($payment['payment_method'] === 'card' && ! ($payment['terminal_approved'] ?? false)) {
                abort(422, 'Confirm the card payment was approved on the store terminal.');
            }
        }

        $role = strtolower((string) $request->user()->role?->role_name);
        if ((float) ($data['discount'] ?? 0) > 0 && ! in_array($role, ['admin', 'administrator', 'manager'], true)) {
            abort(403, 'Only a manager or administrator can apply a discount.');
        }
        if ((float) ($data['tax_rate'] ?? 0) > 0 && ! in_array($role, ['admin', 'administrator', 'manager'], true)) {
            abort(403, 'Only a manager or administrator can change tax.');
        }

        $idempotency = trim((string) $request->header('Idempotency-Key'));
        if (strlen($idempotency) < 8 || strlen($idempotency) > 100) {
            throw new HttpException(400, 'A unique Idempotency-Key header between 8 and 100 characters is required.');
        }
        $key = 'sale:'.hash('sha256', $request->user()->user_id.':'.$idempotency);
        $payloadHash = hash('sha256', json_encode($data, JSON_THROW_ON_ERROR));

        return Cache::store('file')->lock($key.':lock', 30)->block(10, function () use ($key, $payloadHash, $data, $request) {
            $cached = Cache::store('file')->get($key);
            if ($cached) {
                if (! hash_equals($cached['payload_hash'], $payloadHash)) {
                    return response()->json(['message' => 'This Idempotency-Key was already used with different sale details.'], 409);
                }
                return response()->json($cached['body'], 200);
            }

            $result = DB::transaction(function () use ($data, $request) {
                $ids = collect($data['items'])->pluck('product_id')->map(fn ($id) => (int) $id)->sort()->values();
                $products = Product::whereIn('product_id', $ids)->orderBy('product_id')->lockForUpdate()->get()->keyBy('product_id');
                if ($products->count() !== $ids->count()) {
                    abort(422, 'One or more products are no longer available.');
                }
                foreach ($data['items'] as $line) {
                    if ($products[$line['product_id']]->status !== 'active') {
                        abort(422, 'An item in this cart is inactive.');
                    }
                    if ((float) $products[$line['product_id']]->stock_quantity < (float) $line['quantity']) {
                        abort(422, 'Insufficient stock for '.$products[$line['product_id']]->product_name.'.');
                    }
                }

                $exchangeRate = (float) $data['exchange_rate'];
                $factor = $data['currency'] === 'KHR' ? $exchangeRate : 1;
                $lines = [];
                $subtotal = 0.0;
                foreach ($data['items'] as $line) {
                    $product = $products[$line['product_id']];
                    $quantity = round((float) $line['quantity'], 3);
                    $unitPrice = round((float) $product->selling_price * $factor, 2);
                    $lineTotal = round($quantity * $unitPrice, 2);
                    $subtotal += $lineTotal;
                    $lines[] = ['product' => $product, 'quantity' => $quantity, 'unit_price' => $unitPrice, 'subtotal' => $lineTotal];
                }
                $subtotal = round($subtotal, 2);
                $discount = round((float) ($data['discount'] ?? 0), 2);
                if ($discount > $subtotal) abort(422, 'The discount cannot exceed the subtotal.');
                $taxRate = (float) ($data['tax_rate'] ?? config('minimart.tax_rate', 0));
                $tax = round(($subtotal - $discount) * $taxRate, 2);
                $total = round($subtotal - $discount + $tax, 2);

                $paid = 0.0;
                foreach ($data['payments'] as $payment) {
                    $amount = (float) $payment['amount'];
                    $paid += $payment['currency'] === $data['currency']
                        ? $amount
                        : ($payment['currency'] === 'KHR' ? $amount / $exchangeRate : $amount * $exchangeRate);
                }
                $paid = round($paid, 2);
                if ($paid < $total) abort(422, 'The payment amount is less than the sale total.');
                $change = round($paid - $total, 2);

                $sale = Sale::create([
                    'customer_id' => $data['customer_id'] ?? null,
                    'user_id' => $request->user()->user_id,
                    'invoice_number' => 'MM-'.now()->format('ymd').'-'.strtoupper(Str::random(8)),
                    'sale_date' => now(),
                    'subtotal' => $subtotal,
                    'discount' => $discount,
                    'tax' => $tax,
                    'total_amount' => $total,
                    'currency' => $data['currency'],
                    'exchange_rate' => $exchangeRate,
                    'status' => 'completed',
                ]);

                $remaining = $total;
                $cashReceived = [];
                foreach ($data['payments'] as $paymentData) {
                    $amount = round((float) $paymentData['amount'], 2);
                    $paymentRate = $paymentData['currency'] === 'KHR' ? $exchangeRate : 1;
                    $amountInSaleCurrency = $paymentData['currency'] === $data['currency']
                        ? $amount
                        : ($paymentData['currency'] === 'KHR' ? $amount / $exchangeRate : $amount * $exchangeRate);
                    $appliedInSaleCurrency = min($remaining, $amountInSaleCurrency);
                    $appliedAmount = $paymentData['currency'] === $data['currency']
                        ? $appliedInSaleCurrency
                        : ($paymentData['currency'] === 'KHR' ? $appliedInSaleCurrency * $exchangeRate : $appliedInSaleCurrency / $exchangeRate);
                    $appliedAmount = round($appliedAmount, 2);
                    $remaining = max(0, round($remaining - $appliedInSaleCurrency, 2));
                    $sale->payments()->create([
                        'payment_method' => $paymentData['payment_method'],
                        'amount' => $appliedAmount,
                        'currency' => $paymentData['currency'],
                        'exchange_rate' => $paymentRate === 1 ? $exchangeRate : $paymentRate,
                        'payment_status' => 'completed',
                        'transaction_reference' => $paymentData['transaction_reference'] ?? null,
                        'payment_date' => now(),
                    ]);
                    if ($paymentData['payment_method'] === 'cash') {
                        $cashReceived[] = ['currency' => $paymentData['currency'], 'amount_received' => $amount];
                    }
                }

                foreach ($lines as $line) {
                    $line['product']->stock_quantity = round((float) $line['product']->stock_quantity - $line['quantity'], 3);
                    $line['product']->save();
                    $sale->items()->create([
                        'product_id' => $line['product']->product_id,
                        'quantity' => $line['quantity'],
                        'unit_price' => $line['unit_price'],
                        'unit_cost' => $line['product']->cost_price,
                        'subtotal' => $line['subtotal'],
                    ]);
                    StockMovement::create([
                        'product_id' => $line['product']->product_id,
                        'user_id' => $request->user()->user_id,
                        'movement_type' => 'sale_out',
                        'quantity' => $line['quantity'],
                        'reference_type' => 'sale',
                        'reference_id' => $sale->sale_id,
                        'note' => 'Sale '.$sale->invoice_number,
                    ]);
                }

                $body = [
                    'data' => $sale->load(['customer', 'user:user_id,full_name', 'items.product', 'payments']),
                    'receipt' => ['cash_received' => $cashReceived, 'change' => $change, 'change_currency' => $data['currency']],
                ];
                return $body;
            });

            Cache::store('file')->put($key, ['payload_hash' => $payloadHash, 'body' => $result], now()->addDay());
            return response()->json($result, 201);
        });
    }

    public function startKhqr(Request $request, KhqrPaymentService $khqr)
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,customer_id'],
            'currency' => ['required', Rule::in(['USD', 'KHR'])],
            'exchange_rate' => ['required', 'numeric', 'gt:0', 'max:1000000'],
            'discount' => ['nullable', 'numeric', 'min:0', 'max:9999999999'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:1'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'distinct', 'exists:products,product_id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:1000000'],
        ]);

        $khqr->ensureConfigured();
        $role = strtolower((string) $request->user()->role?->role_name);
        if ((float) ($data['discount'] ?? 0) > 0 && ! in_array($role, ['admin', 'administrator', 'manager'], true)) {
            abort(403, 'Only a manager or administrator can apply a discount.');
        }
        if ((float) ($data['tax_rate'] ?? 0) > 0 && ! in_array($role, ['admin', 'administrator', 'manager'], true)) {
            abort(403, 'Only a manager or administrator can change tax.');
        }

        $idempotency = trim((string) $request->header('Idempotency-Key'));
        if (strlen($idempotency) < 8 || strlen($idempotency) > 100) {
            throw new HttpException(400, 'A unique Idempotency-Key header between 8 and 100 characters is required.');
        }
        $key = 'khqr-sale:'.hash('sha256', $request->user()->user_id.':'.$idempotency);
        $payloadHash = hash('sha256', json_encode($data, JSON_THROW_ON_ERROR));

        return Cache::store('file')->lock($key.':lock', 30)->block(10, function () use ($key, $payloadHash, $data, $request, $khqr) {
            $cached = Cache::store('file')->get($key);
            if ($cached) {
                if (! hash_equals($cached['payload_hash'], $payloadHash)) {
                    return response()->json(['message' => 'This Idempotency-Key was already used with different payment details.'], 409);
                }
                return response()->json($cached['body'], 200);
            }

            $body = DB::transaction(function () use ($data, $request, $khqr) {
                $ids = collect($data['items'])->pluck('product_id')->map(fn ($id) => (int) $id)->sort()->values();
                $products = Product::whereIn('product_id', $ids)->orderBy('product_id')->lockForUpdate()->get()->keyBy('product_id');
                if ($products->count() !== $ids->count()) {
                    abort(422, 'One or more products are no longer available.');
                }

                $exchangeRate = (float) $data['exchange_rate'];
                $factor = $data['currency'] === 'KHR' ? $exchangeRate : 1;
                $lines = [];
                $subtotal = 0.0;
                foreach ($data['items'] as $line) {
                    $product = $products[$line['product_id']];
                    if ($product->status !== 'active') {
                        abort(422, 'An item in this cart is inactive.');
                    }
                    $quantity = round((float) $line['quantity'], 3);
                    if ((float) $product->stock_quantity < $quantity) {
                        abort(422, 'Insufficient stock for '.$product->product_name.'.');
                    }
                    $unitPrice = round((float) $product->selling_price * $factor, 2);
                    $lineTotal = round($quantity * $unitPrice, 2);
                    $subtotal += $lineTotal;
                    $lines[] = ['product' => $product, 'quantity' => $quantity, 'unit_price' => $unitPrice, 'subtotal' => $lineTotal];
                }

                $subtotal = round($subtotal, 2);
                $discount = round((float) ($data['discount'] ?? 0), 2);
                if ($discount > $subtotal) {
                    abort(422, 'The discount cannot exceed the subtotal.');
                }
                $taxRate = (float) ($data['tax_rate'] ?? config('minimart.tax_rate', 0));
                $tax = round(($subtotal - $discount) * $taxRate, 2);
                $total = round($subtotal - $discount + $tax, 2);
                if ($total <= 0) {
                    abort(422, 'A KHQR payment total must be greater than zero.');
                }
                if ($data['currency'] === 'KHR' && abs($total - round($total)) > 0.00001) {
                    abort(422, 'KHR KHQR amounts must be whole riel. Adjust the total before creating the QR.');
                }

                $sale = Sale::create([
                    'customer_id' => $data['customer_id'] ?? null,
                    'user_id' => $request->user()->user_id,
                    'invoice_number' => 'MM-'.now()->format('ymd').'-'.strtoupper(Str::random(8)),
                    'sale_date' => now(),
                    'subtotal' => $subtotal,
                    'discount' => $discount,
                    'tax' => $tax,
                    'total_amount' => $total,
                    'currency' => $data['currency'],
                    'exchange_rate' => $exchangeRate,
                    'status' => 'pending',
                ]);

                foreach ($lines as $line) {
                    $sale->items()->create([
                        'product_id' => $line['product']->product_id,
                        'quantity' => $line['quantity'],
                        'unit_price' => $line['unit_price'],
                        'unit_cost' => $line['product']->cost_price,
                        'subtotal' => $line['subtotal'],
                    ]);
                }

                $payment = $sale->payments()->create([
                    'payment_method' => 'khqr',
                    'amount' => $total,
                    'currency' => $data['currency'],
                    'exchange_rate' => $exchangeRate,
                    'payment_status' => 'pending',
                    'payment_date' => now(),
                ]);
                $qr = $khqr->createDynamicQr($sale, $payment);
                $payment->forceFill([
                    'transaction_reference' => $qr['md5'],
                    'qr_payload' => $qr['payload'],
                    'expires_at' => $qr['expires_at'],
                ])->save();

                return [
                    'data' => $sale->load(['customer', 'user:user_id,full_name', 'items.product', 'payments']),
                    'payment' => [
                        'payment_id' => $payment->payment_id,
                        'payment_status' => $payment->payment_status,
                        'amount' => $payment->amount,
                        'currency' => $payment->currency,
                        'invoice_number' => $sale->invoice_number,
                        'qr_payload' => $qr['payload'],
                        'expires_at' => $qr['expires_at']->toIso8601String(),
                    ],
                ];
            });

            Cache::store('file')->put($key, ['payload_hash' => $payloadHash, 'body' => $body], now()->addDay());
            return response()->json($body, 201);
        });
    }

    public function void(Request $request, int $id)
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:1000']]);
        $sale = DB::transaction(function () use ($request, $id, $data) {
            $sale = Sale::whereKey($id)->lockForUpdate()->firstOrFail();
            if ($sale->status !== 'completed') abort(409, 'This sale is already voided or cannot be changed.');
            $items = $sale->items()->orderBy('product_id')->get();
            $ids = $items->pluck('product_id')->sort()->values();
            $products = Product::whereIn('product_id', $ids)->orderBy('product_id')->lockForUpdate()->get()->keyBy('product_id');
            foreach ($items as $item) {
                $product = $products[$item->product_id];
                $product->stock_quantity = round((float) $product->stock_quantity + (float) $item->quantity, 3);
                $product->save();
                StockMovement::create([
                    'product_id' => $product->product_id,
                    'user_id' => $request->user()->user_id,
                    'movement_type' => 'void_in',
                    'quantity' => $item->quantity,
                    'reference_type' => 'sale',
                    'reference_id' => $sale->sale_id,
                    'note' => 'Void '.$sale->invoice_number.': '.$data['reason'],
                ]);
            }
            $sale->status = 'voided';
            $sale->save();
            $sale->payments()->whereIn('payment_status', ['completed', 'pending'])->update(['payment_status' => 'voided']);
            return $sale->fresh()->load(['customer', 'user:user_id,full_name', 'items.product', 'payments']);
        });
        return response()->json(['data' => $sale]);
    }
}
