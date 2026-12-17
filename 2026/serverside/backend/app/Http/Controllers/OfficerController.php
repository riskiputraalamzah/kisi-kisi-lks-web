<?php

namespace App\Http\Controllers;

use App\Http\Resources\VaccinationResource;
use App\Models\Vaccination;
use App\Services\VaccinationService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OfficerController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return VaccinationResource::collection(
            Vaccination::with([...VaccinationService::RELATIONS, 'society.user'])
                ->latest('id')->paginate(15),
        )->additional(['today' => today()->toDateString()]);
    }

    public function update(Request $request, Vaccination $vaccination, VaccinationService $vaccinations): VaccinationResource
    {
        $data = $request->validate([
            'status' => ['required', 'in:approved,vaccinated'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);
        $officer = $request->user()->medical;
        abort_unless($officer?->role === 'officer', 403);

        return new VaccinationResource($vaccinations->updateStatus($vaccination, $officer, $data));
    }
}
