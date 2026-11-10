<?php

namespace App\Http\Controllers\Api;

use App\Models\Customer;
use Illuminate\Database\Eloquent\Model;
use Symfony\Component\HttpKernel\Exception\HttpException;

class CustomerController extends CrudController
{
    protected string $modelClass = Customer::class;
    protected string $keyName = 'customer_id';
    protected array $searchFields = ['customer_name', 'phone', 'email'];

    public function sales(int $id)
    {
        $customer = Customer::findOrFail($id);
        $sales = $customer->sales()->with(['user:user_id,full_name', 'items.product', 'payments'])->orderByDesc('sale_date')->paginate(50);
        return response()->json(['customer' => $customer, 'data' => $sales]);
    }

    protected function rules(?Model $record = null): array
    {
        return [
            'customer_name' => [$record ? 'sometimes' : 'required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string'],
        ];
    }

    protected function beforeDelete(Model $record): void
    {
        if ($record->sales()->exists()) {
            throw new HttpException(409, 'This customer has sales history and cannot be deleted.');
        }
    }
}
