<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Consultation extends Model
{
    protected $fillable = ['disease_history', 'current_symptoms', 'status'];

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Medical::class, 'doctor_id');
    }
}
