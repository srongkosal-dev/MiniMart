<?php

namespace App\Http\Controllers\Api;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;

class EmployeeController extends CrudController
{
    protected string $modelClass = User::class;
    protected string $keyName = 'user_id';
    protected array $searchFields = ['full_name', 'username', 'email', 'phone'];
    protected array $relations = ['role'];

    protected function rules(?Model $record = null): array
    {
        $uniqueUsername = \Illuminate\Validation\Rule::unique('users', 'username')->ignore($record?->user_id, 'user_id');
        $uniqueEmail = \Illuminate\Validation\Rule::unique('users', 'email')->ignore($record?->user_id, 'user_id');

        return [
            'role_id' => [$record ? 'sometimes' : 'required', 'integer', 'exists:roles,role_id'],
            'full_name' => [$record ? 'sometimes' : 'required', 'string', 'max:150'],
            'username' => [$record ? 'sometimes' : 'required', 'string', 'max:100', $uniqueUsername],
            'email' => ['nullable', 'email', 'max:150', $uniqueEmail],
            'phone' => ['nullable', 'string', 'max:30'],
            'status' => [$record ? 'sometimes' : 'required', 'in:active,inactive'],
            'password' => [$record ? 'sometimes' : 'required', 'string', 'min:8', 'max:255'],
        ];
    }

    public function index(Request $request)
    {
        $query = User::with('role')->select(['user_id', 'role_id', 'full_name', 'username', 'email', 'phone', 'status', 'created_at']);
        if ($request->filled('search')) {
            $term = '%'.trim((string) $request->query('search')).'%';
            $query->where(fn ($builder) => $builder->where('full_name', 'like', $term)->orWhere('username', 'like', $term)->orWhere('email', 'like', $term)->orWhere('phone', 'like', $term));
        }
        return response()->json($query->orderByDesc('user_id')->paginate(min(100, max(1, (int) $request->query('per_page', 20)))));
    }

    protected function afterCreate(Model $record, array $data, Request $request): void
    {
        // The User model's hashed cast converts this validated password before storage.
    }

    public function destroy(int $id)
    {
        $record = User::findOrFail($id);
        if ((int) $record->user_id === (int) request()->user()->user_id) {
            throw new HttpException(409, 'You cannot deactivate your own account.');
        }
        $record->status = 'inactive';
        $record->save();
        return response()->json(['message' => 'Employee account deactivated.']);
    }

    public function roles()
    {
        return response()->json(['data' => Role::query()->orderBy('role_name')->get(['role_id', 'role_name', 'description'])]);
    }
}
