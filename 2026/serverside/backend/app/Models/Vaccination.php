<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Vaccination extends Model
{
    protected $fillable = ['consultation_id', 'spot_id', 'dose', 'date', 'status', 'officer_id', 'vaccinated_on'];

    protected function casts(): array
    {
        return [
            'dose' => 'integer',
            'date' => 'immutable_date',
            'vaccinated_on' => 'immutable_date',
        ];
    }

    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
    }

    public function society(): BelongsTo
    {
        return $this->belongsTo(Society::class);
    }

    public function spot(): BelongsTo
    {
        return $this->belongsTo(Spot::class);
    }
}
