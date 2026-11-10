<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    protected $table = 'sales';
    protected $primaryKey = 'sale_id';
    protected $fillable = [
        'customer_id', 'user_id', 'invoice_number', 'sale_date', 'subtotal', 'discount',
        'tax', 'total_amount', 'currency', 'exchange_rate', 'status',
    ];

    protected function casts(): array
    {
        return [
            'sale_date' => 'datetime', 'subtotal' => 'decimal:2', 'discount' => 'decimal:2',
            'tax' => 'decimal:2', 'total_amount' => 'decimal:2', 'exchange_rate' => 'decimal:4',
        ];
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class, 'customer_id', 'customer_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function items()
    {
        return $this->hasMany(SaleItem::class, 'sale_id', 'sale_id');
    }

    public function payments()
    {
        return $this->hasMany(Payment::class, 'sale_id', 'sale_id');
    }
}
