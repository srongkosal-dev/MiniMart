<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class InventoryController extends Controller
{
    public function index(Request $request)
    {
        $products = Product::with('category:category_id,category_name')->when($request->filled('search'), function ($query) use ($request) {
            $term = '%'.trim((string) $request->query('search')).'%';
            $query->where(fn ($q) => $q->where('product_name', 'like', $term)->orWhere('barcode', 'like', $term));
        })->when($request->query('stock') === 'low', fn ($query) => $query->whereColumn('stock_quantity', '<=', 'minimum_stock'))
            ->orderBy('product_name')->paginate(min(100, max(1, (int) $request->query('per_page', 20))));

        $movements = StockMovement::with(['product:product_id,product_name,barcode', 'user:user_id,full_name'])
            ->orderByDesc('movement_date')->limit(30)->get();

        return response()->json(['products' => $products, 'movements' => $movements]);
    }

    public function adjust(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,product_id'],
            'direction' => ['required', Rule::in(['in', 'out'])],
            'quantity' => ['required', 'numeric', 'gt:0', 'max:1000000'],
            'note' => ['required', 'string', 'max:1000'],
        ]);

        $movement = DB::transaction(function () use ($data, $request) {
            $product = Product::whereKey($data['product_id'])->lockForUpdate()->firstOrFail();
            $quantity = round((float) $data['quantity'], 3);
            $current = (float) $product->stock_quantity;
            if ($data['direction'] === 'out' && $quantity > $current) {
                abort(422, 'An adjustment cannot reduce stock below zero.');
            }
            $product->stock_quantity = round($current + ($data['direction'] === 'in' ? $quantity : -$quantity), 3);
            $product->save();
            return StockMovement::create([
                'product_id' => $product->product_id,
                'user_id' => $request->user()->user_id,
                'movement_type' => $data['direction'] === 'in' ? 'adjustment_in' : 'adjustment_out',
                'quantity' => $quantity,
                'reference_type' => 'manual',
                'reference_id' => null,
                'note' => $data['note'],
                'movement_date' => now(),
            ]);
        });

        return response()->json(['data' => $movement->load(['product', 'user:user_id,full_name'])], 201);
    }
}
