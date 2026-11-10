<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Purchase extends Model
{
    protected $table = 'purchases';
    protected $primaryKey = 'purchase_id';
    protected $fillable = [
        'supplier_id', 'user_id', 'purchase_date', 'total_amount', 'currency', 'exchange_rate', 'status',
    ];

    protected function casts(): array
    {
        return ['purchase_date' => 'datetime', 'total_amount' => 'decimal:2', 'exchange_rate' => 'decimal:4'];
    }

    public function supplier()
    {
        return $this->belongsTo(Supplier::class, 'supplier_id', 'supplier_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function items()
    {
        return $this->hasMany(PurchaseItem::class, 'purchase_id', 'purchase_id');
    }
}
