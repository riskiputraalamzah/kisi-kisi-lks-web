<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreVaccinationRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'disease_history' => ['nullable', 'string', 'max:2000'],
            'current_symptoms' => ['nullable', 'string', 'max:2000'],
            'dose' => ['required', 'integer', 'in:1,2'],
            'spot_id' => ['required', 'integer', 'exists:spots,id'],
            'date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
        ];
    }
}
