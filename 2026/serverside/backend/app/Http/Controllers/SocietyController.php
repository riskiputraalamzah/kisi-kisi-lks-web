<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVaccinationRequest;
use App\Http\Resources\VaccinationResource;
use App\Models\Spot;
use App\Services\VaccinationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SocietyController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $vaccinations = $request->user()->society->vaccinations()
            ->with(VaccinationService::RELATIONS)->latest('id')->get();
        $first = $vaccinations->firstWhere('dose', 1);

        return response()->json([
            'requests' => VaccinationResource::collection($vaccinations),
            'today' => today()->toDateString(),
            'earliest_second_date' => $first?->vaccinated_on?->addDays(30)->toDateString(),
        ]);
    }

    public function spots(): JsonResponse
    {
        return response()->json(Spot::with('regional')->orderBy('name')->get());
    }

    public function store(StoreVaccinationRequest $request, VaccinationService $vaccinations): JsonResponse
    {
        $vaccination = $vaccinations->requestDose($request->user()->society, $request->validated());

        return (new VaccinationResource($vaccination))->response()->setStatusCode(201);
    }
}
