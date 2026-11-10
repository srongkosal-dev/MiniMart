<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StockMovement extends Model
{
    protected $table = 'stock_movements';
    protected $primaryKey = 'movement_id';
    protected $fillable = [
        'product_id', 'user_id', 'movement_type', 'quantity', 'reference_type',
        'reference_id', 'note', 'movement_date',
    ];

    protected function casts(): array
    {
        return ['quantity' => 'decimal:3', 'movement_date' => 'datetime'];
    }

    public function product()
    {
        return $this->belongsTo(Product::class, 'product_id', 'product_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }
}
