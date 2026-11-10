<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $query = Purchase::with(['supplier:supplier_id,supplier_name', 'user:user_id,full_name'])
            ->withCount('items');
        if ($request->filled('search')) {
            $term = '%'.trim((string) $request->query('search')).'%';
            $query->where(fn ($builder) => $builder->where('purchase_id', 'like', $term)->orWhereHas('supplier', fn ($supplier) => $supplier->where('supplier_name', 'like', $term)));
        }
        if ($request->filled('supplier_id')) {
            $query->where('supplier_id', $request->integer('supplier_id'));
        }
        if ($request->filled('from')) {
            $query->whereDate('purchase_date', '>=', $request->query('from'));
        }
        if ($request->filled('to')) {
            $query->whereDate('purchase_date', '<=', $request->query('to'));
        }
        return response()->json($query->orderByDesc('purchase_date')->paginate(min(100, max(1, (int) $request->query('per_page', 20)))));
    }

    public function show(int $id)
    {
        return response()->json(['data' => Purchase::with(['supplier', 'user:user_id,full_name', 'items.product'])->findOrFail($id)]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'supplier_id' => ['required', 'integer', 'exists:suppliers,supplier_id'],
            'currency' => ['required', Rule::in(['USD', 'KHR'])],
            'exchange_rate' => ['required', 'numeric', 'gt:0', 'max:1000000'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'distinct', 'exists:products,product_id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:1000000'],
            'items.*.unit_cost' => ['required', 'numeric', 'min:0', 'max:9999999999'],
        ]);

        $idempotency = trim((string) $request->header('Idempotency-Key'));
        if (strlen($idempotency) < 8 || strlen($idempotency) > 100) {
            abort(400, 'A unique Idempotency-Key header between 8 and 100 characters is required.');
        }
        $key = 'purchase:'.hash('sha256', $request->user()->user_id.':'.$idempotency);
        $payloadHash = hash('sha256', json_encode($data, JSON_THROW_ON_ERROR));

        return Cache::store('file')->lock($key.':lock', 30)->block(10, function () use ($key, $payloadHash, $data, $request) {
            $cached = Cache::store('file')->get($key);
            if ($cached) {
                if (! hash_equals($cached['payload_hash'], $payloadHash)) {
                    return response()->json(['message' => 'This Idempotency-Key was already used with different purchase details.'], 409);
                }
                return response()->json($cached['body'], 200);
            }

            $purchase = DB::transaction(function () use ($data, $request) {
            $ids = collect($data['items'])->pluck('product_id')->map(fn ($id) => (int) $id)->sort()->values();
            $products = Product::whereIn('product_id', $ids)->orderBy('product_id')->lockForUpdate()->get()->keyBy('product_id');
            if ($products->count() !== $ids->count()) {
                abort(422, 'One or more products are no longer available.');
            }

            $lines = [];
            $total = 0.0;
            $costFactor = $data['currency'] === 'KHR' ? (float) $data['exchange_rate'] : 1;
            foreach ($data['items'] as $line) {
                $quantity = round((float) $line['quantity'], 3);
                $unitCost = round((float) $line['unit_cost'], 2);
                $subtotal = round($quantity * $unitCost, 2);
                $total += $subtotal;
                $lines[] = [...$line, 'quantity' => $quantity, 'unit_cost' => $unitCost, 'subtotal' => $subtotal];
            }

            $purchase = Purchase::create([
                'supplier_id' => $data['supplier_id'],
                'user_id' => $request->user()->user_id,
                'purchase_date' => now(),
                'total_amount' => round($total, 2),
                'currency' => $data['currency'],
                'exchange_rate' => $data['exchange_rate'],
                'status' => 'completed',
            ]);

            foreach ($lines as $line) {
                $purchase->items()->create($line);
                $product = $products[$line['product_id']];
                $product->stock_quantity = round((float) $product->stock_quantity + $line['quantity'], 3);
                $product->cost_price = round($line['unit_cost'] / $costFactor, 2);
                $product->save();
                StockMovement::create([
                    'product_id' => $product->product_id,
                    'user_id' => $request->user()->user_id,
                    'movement_type' => 'purchase_in',
                    'quantity' => $line['quantity'],
                    'reference_type' => 'purchase',
                    'reference_id' => $purchase->purchase_id,
                    'note' => 'Purchase '.$purchase->purchase_id,
                ]);
            }
            return $purchase;
            });

            $body = ['data' => $purchase->load(['supplier', 'user:user_id,full_name', 'items.product'])];
            Cache::store('file')->put($key, ['payload_hash' => $payloadHash, 'body' => $body], now()->addDay());
            return response()->json($body, 201);
        });
    }
}
