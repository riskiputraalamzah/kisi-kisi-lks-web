<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class RegisterSocietyRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'id_card_number' => ['required', 'digits:8', 'unique:users,login_id'],
            'name' => ['required', 'string', 'max:120'],
            'password' => ['required', 'string', Password::min(8), 'max:72'],
            'born_date' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'gender' => ['required', Rule::in(['male', 'female'])],
            'address' => ['required', 'string', 'max:500'],
            'regional_id' => ['required', 'integer', 'exists:regionals,id'],
        ];
    }
}
