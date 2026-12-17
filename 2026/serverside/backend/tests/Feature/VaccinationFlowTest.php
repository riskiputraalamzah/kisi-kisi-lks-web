<?php

namespace Tests\Feature;

use App\Models\Regional;
use App\Models\Spot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class VaccinationFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_hashes_the_password_and_ignores_an_injected_role(): void
    {
        $this->seed();

        $this->postJson('/api/register', [
            'id_card_number' => '00123456',
            'name' => 'Participant',
            'password' => 'Password123!',
            'born_date' => '2000-03-12',
            'gender' => 'female',
            'address' => 'Sidoarjo',
            'regional_id' => Regional::firstOrFail()->id,
            'role' => 'officer',
        ])->assertCreated();

        $user = User::where('login_id', '00123456')->firstOrFail();
        $this->assertTrue(Hash::check('Password123!', $user->password));
        $this->assertSame('society', $user->role);
        $this->assertDatabaseHas('societies', ['user_id' => $user->id]);
    }

    public function test_access_and_second_dose_rules_are_enforced_by_the_api(): void
    {
        $this->travelTo(now()->setDate(2026, 2, 10)->startOfDay());
        $this->seed();

        $this->getJson('/api/society/dashboard')->assertUnauthorized();
        $participant = $this->participant('00123456');
        $other = $this->participant('00123457');
        $officer = User::where('role', 'officer')->firstOrFail();
        $spot = Spot::where('serve', 3)->firstOrFail();
        $payload = [
            'spot_id' => $spot->id,
            'date' => '2026-02-10',
            'disease_history' => 'Demo history',
            'current_symptoms' => 'Demo symptoms',
        ];

        $this->actingAs($participant)->getJson('/api/officer/requests')->assertForbidden();
        $this->postJson('/api/society/requests', ['dose' => 2] + $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('dose');

        $first = $this->postJson('/api/society/requests', ['dose' => 1] + $payload)
            ->assertCreated()->assertJsonPath('data.consultation.status', 'pending');
        $url = '/api/officer/requests/'.$first->json('data.id');

        $this->postJson('/api/society/requests', ['dose' => 1] + $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('dose');
        $this->patchJson($url, ['status' => 'approved'])->assertForbidden();
        $this->actingAs($other)->getJson('/api/society/dashboard')->assertJsonCount(0, 'requests');

        $this->actingAs($officer)->getJson('/api/society/dashboard')->assertForbidden();
        $this->patchJson($url, ['status' => 'vaccinated'])->assertConflict();
        $this->patchJson($url, ['status' => 'approved', 'notes' => 'Reviewed'])
            ->assertOk()->assertJsonPath('data.consultation.status', 'accepted');
        $this->patchJson($url, ['status' => 'vaccinated'])
            ->assertOk()->assertJsonPath('data.vaccinated_on', '2026-02-10');

        $this->actingAs($participant)->getJson('/api/society/dashboard')
            ->assertJsonPath('requests.0.status', 'vaccinated')
            ->assertJsonPath('earliest_second_date', '2026-03-12');

        $this->postJson('/api/society/requests', ['dose' => 2, 'date' => '2026-03-11'] + $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('date');
        $second = $this->postJson('/api/society/requests', ['dose' => 2, 'date' => '2026-03-12'] + $payload)
            ->assertCreated()->assertJsonPath('data.dose', 2);
        $this->postJson('/api/society/requests', ['dose' => 3] + $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('dose');

        $secondUrl = '/api/officer/requests/'.$second->json('data.id');
        $this->actingAs($officer)->patchJson($secondUrl, ['status' => 'approved'])->assertOk();
        $this->patchJson($secondUrl, ['status' => 'vaccinated'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');

        $this->travelTo(now()->setDate(2026, 3, 12)->startOfDay());
        $this->patchJson($secondUrl, ['status' => 'vaccinated'])->assertOk();
        $this->assertDatabaseCount('vaccinations', 2);
        $this->assertDatabaseCount('consultations', 2);
    }

    private function participant(string $id): User
    {
        $user = User::create([
            'name' => 'Demo Participant',
            'login_id' => $id,
            'password' => 'Password123!',
            'role' => 'society',
        ]);
        $user->society()->create([
            'regional_id' => Regional::firstOrFail()->id,
            'born_date' => '2000-03-12',
            'gender' => 'female',
            'address' => 'Sidoarjo',
        ]);

        return $user;
    }
}
