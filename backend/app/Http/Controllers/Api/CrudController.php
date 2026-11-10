<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

abstract class CrudController extends Controller
{
    protected string $modelClass;
    protected string $keyName;
    protected array $searchFields = [];
    protected array $relations = [];

    public function index(Request $request)
    {
        $query = ($this->modelClass)::query()->with($this->relations);
        $search = trim((string) $request->query('search', ''));

        if ($search !== '' && $this->searchFields) {
            $query->where(function ($subquery) use ($search) {
                foreach ($this->searchFields as $field) {
                    $subquery->orWhere($field, 'like', '%'.$search.'%');
                }
            });
        }

        $this->applyFilters($query, $request);
        $pageSize = min(100, max(1, (int) $request->query('per_page', 20)));

        return response()->json($query->orderByDesc($this->keyName)->paginate($pageSize));
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $record = DB::transaction(function () use ($data, $request) {
            $record = ($this->modelClass)::create($data);
            $this->afterCreate($record, $data, $request);
            return $record;
        });

        return response()->json(['data' => $record->fresh()->load($this->relations)], 201);
    }

    public function show(Request $request, int $id)
    {
        return response()->json(['data' => ($this->modelClass)::with($this->relations)->findOrFail($id)]);
    }

    public function update(Request $request, int $id)
    {
        $record = ($this->modelClass)::findOrFail($id);
        DB::transaction(function () use ($record, $request) {
            $record->fill($request->validate($this->rules($record)))->save();
        });

        return response()->json(['data' => $record->fresh()->load($this->relations)]);
    }

    public function destroy(int $id)
    {
        $record = ($this->modelClass)::findOrFail($id);
        DB::transaction(function () use ($record) {
            $this->beforeDelete($record);
            if ($record->isDirty()) {
                $record->save();
            } else {
                $record->delete();
            }
        });

        return response()->json(['message' => 'Record deleted.']);
    }

    protected function rules(?Model $record = null): array
    {
        return [];
    }

    protected function applyFilters($query, Request $request): void {}

    protected function afterCreate(Model $record, array $data, Request $request): void {}

    protected function beforeDelete(Model $record): void {}

    protected function unique(string $table, string $column, ?Model $record = null, ?string $key = null)
    {
        return Rule::unique($table, $column)->ignore($record?->{$key ?? $this->keyName}, $key ?? $this->keyName);
    }
}
