<?php

namespace Database\Seeders;

use App\Models\Regional;
use App\Models\Spot;
use App\Models\User;
use App\Models\Vaccine;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $sidoarjo = Regional::firstOrCreate(['province' => 'Jawa Timur', 'district' => 'Sidoarjo']);
        $surabaya = Regional::firstOrCreate(['province' => 'Jawa Timur', 'district' => 'Surabaya']);
        $vaccine = Vaccine::firstOrCreate(['name' => 'Demo Vaccine']);

        foreach (
            [
                ['Puskesmas Sidoarjo', 'Sidoarjo, Jawa Timur', $sidoarjo->id, 3],
                ['RSUD Sidoarjo', 'Sidoarjo, Jawa Timur', $sidoarjo->id, 3],
                ['Puskesmas Surabaya', 'Surabaya, Jawa Timur', $surabaya->id, 1],
            ] as [$name, $address, $regionalId, $serve]
        ) {
            $spot = Spot::firstOrCreate(['name' => $name], [
                'address' => $address,
                'regional_id' => $regionalId,
                'capacity' => 50,
                'serve' => $serve,
            ]);
            $spot->vaccines()->syncWithoutDetaching([$vaccine->id]);
        }

        if (app()->environment('local', 'testing')) {
            $officer = User::firstOrCreate(['login_id' => 'officer'], [
                'name' => 'Demo Officer',
                'role' => 'officer',
                'password' => 'officer',
            ]);
            $officer->medical()->firstOrCreate([], ['role' => 'officer']);
        }
    }
}
