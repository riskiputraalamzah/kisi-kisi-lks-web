<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }

        DB::transaction(function () {
            $cashier = User::firstOrCreate(['username' => 'kasir'], [
                'nama' => 'Rani Pratama',
                'password' => 'password',
            ]);

            $menu = [
                'Makanan Berat' => [
                    ['Nasi Goreng Kantin', 12000, 30],
                    ['Mie Ayam Bakso', 14000, 25],
                    ['Ayam Geprek', 15000, 18],
                ],
                'Minuman' => [
                    ['Es Teh Manis', 4000, 50],
                    ['Air Mineral', 3000, 40],
                ],
                'Jajanan & Snack' => [
                    ['Roti Bakar Cokelat', 8000, 5],
                    ['Pisang Goreng', 3000, 20],
                ],
            ];

            $date = today()->toDateString();
            foreach ($menu as $title => $products) {
                $category = DB::table('categories')->where('title', $title)->first();
                $categoryId = $category->id ?? DB::table('categories')->insertGetId([
                    'title' => $title,
                    'user_id' => $cashier->id,
                ]);

                foreach ($products as [$name, $price, $stock]) {
                    $exists = DB::table('products')->where('category_id', $categoryId)->where('title', $name)->exists();

                    if ($exists) {
                        continue;
                    }

                    $id = DB::table('products')->insertGetId([
                        'title' => $name,
                        'unit_price' => $price,
                        'category_id' => $categoryId,
                        'user_id' => $cashier->id,
                        'created_date' => $date,
                    ]);

                    DB::table('stock')->insert(['product_id' => $id, 'stock' => $stock, 'date' => $date]);
                }
            }
        });
    }
}
