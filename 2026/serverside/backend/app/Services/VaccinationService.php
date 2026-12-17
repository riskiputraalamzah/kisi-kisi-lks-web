<?php

namespace App\Services;

use App\Models\Medical;
use App\Models\Society;
use App\Models\Spot;
use App\Models\Vaccination;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VaccinationService
{
    public const RELATIONS = ['spot', 'consultation.doctor.user'];

    public function requestDose(Society $society, array $data): Vaccination
    {
        try {
            return DB::transaction(function () use ($society, $data) {
                $society = Society::query()->lockForUpdate()->findOrFail($society->id);
                $dose = (int) $data['dose'];
                $vaccinations = $society->vaccinations()->get()->keyBy('dose');

                if ($vaccinations->has($dose)) {
                    throw ValidationException::withMessages(['dose' => 'A request for this dose already exists.']);
                }

                if ($dose === 2) {
                    $first = $vaccinations->get(1);
                    if ($first?->status !== 'vaccinated' || ! $first->vaccinated_on) {
                        throw ValidationException::withMessages(['dose' => 'Complete the first dose before requesting the second dose.']);
                    }
                    $earliest = $first->vaccinated_on->addDays(30)->toDateString();
                    if ($data['date'] < $earliest) {
                        throw ValidationException::withMessages(['date' => "Choose a date on or after {$earliest}, at least 30 days after the first dose."]);
                    }
                }

                $spot = Spot::findOrFail($data['spot_id']);
                if (! in_array((int) $spot->serve, [$dose, 3], true)) {
                    throw ValidationException::withMessages(['spot_id' => 'This spot does not serve the selected dose.']);
                }

                $consultation = $society->consultations()->create(
                    Arr::only($data, ['disease_history', 'current_symptoms']) + ['status' => 'pending'],
                );

                return $society->vaccinations()->create([
                    'consultation_id' => $consultation->id,
                    'spot_id' => $spot->id,
                    'dose' => $dose,
                    'date' => $data['date'],
                    'status' => 'pending',
                ])->load(self::RELATIONS);
            }, 3);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['dose' => 'A request for this dose already exists.']);
        }
    }

    public function updateStatus(Vaccination $vaccination, Medical $officer, array $data): Vaccination
    {
        return DB::transaction(function () use ($vaccination, $officer, $data) {
            $vaccination = Vaccination::query()->lockForUpdate()->findOrFail($vaccination->id);
            $target = $data['status'];
            if ($vaccination->status === $target) {
                return $vaccination->load([...self::RELATIONS, 'society.user']);
            }

            $expected = $target === 'approved' ? 'pending' : 'approved';
            abort_unless($vaccination->status === $expected, 409, 'This request has changed. Refresh the list and try again.');

            if ($target === 'vaccinated') {
                if ($vaccination->date->gt(today())) {
                    throw ValidationException::withMessages(['status' => 'Vaccination can be recorded on or after the scheduled date.']);
                }
                $vaccination->vaccinated_on = today();
            } else {
                $vaccination->consultation->status = 'accepted';
            }

            if (array_key_exists('notes', $data)) {
                $vaccination->consultation->doctor_notes = $data['notes'];
            }
            $vaccination->consultation->save();
            $vaccination->officer_id = $officer->id;
            $vaccination->status = $target;
            $vaccination->save();

            return $vaccination->load([...self::RELATIONS, 'society.user']);
        }, 3);
    }
}
