<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VaccinationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'dose' => $this->dose,
            'date' => $this->date->toDateString(),
            'vaccinated_on' => $this->vaccinated_on?->toDateString(),
            'status' => $this->status,
            'spot' => $this->spot->only(['id', 'name', 'address']),
            'consultation' => [
                'status' => $this->consultation->status,
                'disease_history' => $this->consultation->disease_history,
                'current_symptoms' => $this->consultation->current_symptoms,
                'doctor_name' => $this->consultation->doctor?->user->name,
                'doctor_notes' => $this->consultation->doctor_notes,
            ],
            'society' => $this->whenLoaded('society', fn () => [
                'name' => $this->society->user->name,
                'id_card_number' => $this->society->user->login_id,
            ]),
        ];
    }
}
