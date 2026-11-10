<?php

namespace App\Http\Controllers\Api;

use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends CrudController
{
    protected string $modelClass = Product::class;
    protected string $keyName = 'product_id';
    protected array $searchFields = ['product_name', 'barcode', 'description'];
    protected array $relations = ['category'];

    public function index(Request $request)
    {
        $query = Product::with('category:category_id,category_name');
        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $term = '%'.$search.'%';
            $query->where(fn ($builder) => $builder->where('product_name', 'like', $term)->orWhere('barcode', 'like', $term)->orWhere('description', 'like', $term));
        }
        $this->applyFilters($query, $request);
        if (strtolower((string) $request->user()->role?->role_name) === 'cashier') {
            $query->where('status', 'active');
        }
        $page = $query->orderBy('product_name')->paginate(min(100, max(1, (int) $request->query('per_page', 20))));
        if (strtolower((string) $request->user()->role?->role_name) === 'cashier') {
            $page->getCollection()->each(fn ($product) => $product->makeHidden(['cost_price']));
        }
        return response()->json($page);
    }

    public function show(Request $request, int $id)
    {
        $product = Product::with('category')->findOrFail($id);
        if (strtolower((string) $request->user()->role?->role_name) === 'cashier') {
            abort_unless($product->status === 'active', 404);
            $product->makeHidden(['cost_price']);
        }
        return response()->json(['data' => $product]);
    }

    public function destroy(int $id)
    {
        $product = Product::findOrFail($id);
        $product->status = 'inactive';
        $product->save();
        return response()->json(['message' => 'Product deactivated.']);
    }

    protected function rules(?\Illuminate\Database\Eloquent\Model $record = null): array
    {
        $required = $record ? 'sometimes' : 'required';

        return [
            'category_id' => [$required, 'integer', 'exists:categories,category_id'],
            'product_name' => [$required, 'string', 'max:150'],
            'barcode' => ['nullable', 'string', 'max:100', $this->unique('products', 'barcode', $record)],
            'description' => ['nullable', 'string'],
            'cost_price' => [$required, 'numeric', 'min:0'],
            'selling_price' => [$required, 'numeric', 'min:0'],
            'minimum_stock' => [$required, 'numeric', 'min:0'],
            'unit' => [$required, 'string', 'max:30'],
            'status' => [$required, Rule::in(['active', 'inactive'])],
            ...($record ? [] : ['stock_quantity' => ['nullable', 'numeric', 'min:0']]),
        ];
    }

    protected function applyFilters($query, Request $request): void
    {
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }
        if ($request->query('stock') === 'low') {
            $query->whereColumn('stock_quantity', '<=', 'minimum_stock')->where('stock_quantity', '>', 0);
        } elseif ($request->query('stock') === 'out') {
            $query->where('stock_quantity', '<=', 0);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }
    }

    protected function afterCreate(\Illuminate\Database\Eloquent\Model $record, array $data, Request $request): void
    {
        $quantity = (float) ($data['stock_quantity'] ?? 0);
        if ($quantity > 0) {
            StockMovement::create([
                'product_id' => $record->product_id,
                'user_id' => $request->user()->user_id,
                'movement_type' => 'adjustment_in',
                'quantity' => $quantity,
                'reference_type' => 'product',
                'reference_id' => $record->product_id,
                'note' => 'Initial stock on product creation',
            ]);
        }
    }

    protected function beforeDelete(\Illuminate\Database\Eloquent\Model $record): void
    {
        $record->status = 'inactive';
        $record->save();
    }
}
