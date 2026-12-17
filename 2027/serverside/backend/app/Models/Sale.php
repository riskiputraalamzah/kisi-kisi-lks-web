<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sale extends Model
{
    protected $table = 'transactions';

    public $timestamps = false;

    protected $fillable = [
        'user_id', 'invoice_code', 'request_id', 'subtotal', 'discount',
        'total_amount', 'paid_amount', 'change_amount', 'payment_method', 'transaction_date',
    ];

    protected $hidden = ['request_id'];

    protected function casts(): array
    {
        return ['transaction_date' => 'immutable_datetime'];
    }

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(SaleItem::class, 'transaction_id')->orderBy('id');
    }
}
