<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SaleItem extends Model
{
    protected $table = 'detail_transactions';

    public $timestamps = false;

    protected $fillable = ['product_id', 'qty', 'unit_price', 'subtotal', 'discount'];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
