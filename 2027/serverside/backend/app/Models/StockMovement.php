<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StockMovement extends Model
{
    protected $table = 'stock';

    public $timestamps = false;

    protected $fillable = ['stock', 'date'];
}
