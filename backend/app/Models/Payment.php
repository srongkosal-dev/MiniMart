<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $table = 'payments';
    protected $primaryKey = 'payment_id';
    protected $fillable = [
        'sale_id', 'payment_method', 'amount', 'currency', 'exchange_rate', 'payment_status',
        'transaction_reference', 'provider_reference', 'qr_payload', 'expires_at', 'paid_at', 'payment_date',
    ];

    protected $hidden = ['qr_payload'];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'exchange_rate' => 'decimal:4',
            'payment_date' => 'datetime',
            'expires_at' => 'datetime',
            'paid_at' => 'datetime',
        ];
    }

    public function sale()
    {
        return $this->belongsTo(Sale::class, 'sale_id', 'sale_id');
    }
}
