<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Regional extends Model
{
    public $timestamps = false;

    protected $table = 'regionals';

    protected $fillable = ['province', 'district'];
}
