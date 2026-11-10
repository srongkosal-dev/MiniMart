<?php

namespace App\Http\Controllers\Api;

use App\Models\Category;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpKernel\Exception\HttpException;

class CategoryController extends CrudController
{
    protected string $modelClass = Category::class;
    protected string $keyName = 'category_id';
    protected array $searchFields = ['category_name', 'description'];
    protected array $relations = [];

    public function products(int $id)
    {
        $category = Category::findOrFail($id);
        return response()->json(['category' => $category, 'data' => $category->products()->orderBy('product_name')->paginate(50)]);
    }

    public function index(Request $request)
    {
        $query = Category::query()->withCount('products');
        if ($request->filled('search')) {
            $term = '%'.trim((string) $request->query('search')).'%';
            $query->where(fn ($builder) => $builder->where('category_name', 'like', $term)->orWhere('description', 'like', $term));
        }
        return response()->json($query->orderBy('category_name')->paginate(min(100, max(1, (int) $request->query('per_page', 20)))));
    }

    protected function rules(?Model $record = null): array
    {
        return [
            'category_name' => [$record ? 'sometimes' : 'required', 'string', 'max:100', Rule::unique('categories', 'category_name')->ignore($record?->category_id, 'category_id')],
            'description' => ['nullable', 'string'],
        ];
    }

    protected function beforeDelete(Model $record): void
    {
        if ($record->products()->exists()) {
            throw new HttpException(409, 'This category still has products. Move or deactivate those products before deleting the category.');
        }
    }
}
