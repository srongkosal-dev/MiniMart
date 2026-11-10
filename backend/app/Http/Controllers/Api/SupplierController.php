<?php

namespace App\Http\Controllers\Api;

use App\Models\Supplier;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpKernel\Exception\HttpException;

class SupplierController extends CrudController
{
    protected string $modelClass = Supplier::class;
    protected string $keyName = 'supplier_id';
    protected array $searchFields = ['supplier_name', 'contact_person', 'phone', 'email'];

    public function purchases(int $id)
    {
        $supplier = Supplier::findOrFail($id);
        $purchases = $supplier->purchases()->with(['user:user_id,full_name', 'items.product'])->orderByDesc('purchase_date')->paginate(50);
        return response()->json(['supplier' => $supplier, 'data' => $purchases]);
    }

    protected function rules(?Model $record = null): array
    {
        return [
            'supplier_name' => [$record ? 'sometimes' : 'required', 'string', 'max:150'],
            'contact_person' => ['nullable', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string'],
        ];
    }

    protected function beforeDelete(Model $record): void
    {
        if ($record->purchases()->exists()) {
            throw new HttpException(409, 'This supplier has purchase history and cannot be deleted.');
        }
    }
}
