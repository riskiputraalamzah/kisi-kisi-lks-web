<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class KantinkuTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_cashier_login_profile_expiration_and_logout(): void
    {
        $this->get('/api/categories')->assertUnauthorized();
        $this->postJson('/api/login', ['username' => 'kasir1', 'password' => 'incorrect'])->assertUnauthorized();

        $token = $this->login();
        $this->callApi('GET', '/api/me', $token)->assertOk()->assertJsonPath('user.username', 'kasir1');
        $this->callApi('POST', '/api/logout', $token)->assertOk();
        $this->callApi('GET', '/api/me', $token)->assertUnauthorized();

        $expired = User::where('username', 'kasir1')->firstOrFail()->createToken('expired', ['*'], now()->subMinute());
        $this->callApi('GET', '/api/me', $expired->plainTextToken)->assertUnauthorized();
    }

    public function test_product_search_filters_and_stock_intake(): void
    {
        $token = $this->login();
        $product = DB::table('products')->where('title', 'Es Teh Manis')->first();

        $this->callApi('GET', '/api/products?category_id='.$product->category_id.'&search=es%20teh', $token)
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.stock', 50);
        $this->callApi('GET', '/api/products?search=%25', $token)->assertJsonCount(0, 'data');
        $this->callApi('POST', '/api/stock', $token, ['product_id' => $product->id, 'stock' => 0])
            ->assertUnprocessable();
        $this->callApi('POST', '/api/stock', $token, ['product_id' => $product->id, 'stock' => 4])
            ->assertCreated();
        $this->callApi('GET', '/api/stock?search=es%20teh', $token)->assertJsonPath('data.0.stock', 54);
    }

    public function test_checkout_calculates_totals_and_saves_stock_only_once(): void
    {
        $token = $this->login();
        $product = DB::table('products')->where('title', 'Nasi Goreng Kantin')->first();
        $payload = [
            'request_id' => (string) Str::uuid(),
            'items' => [['product_id' => $product->id, 'qty' => 2]],
            'discount' => 3000,
            'paid_amount' => 50000,
            'total_amount' => 1000,
            'change_amount' => 49000,
            'payment_method' => 'TUNAI',
        ];
        $invoice = $this->callApi('POST', '/api/transactions', $token, $payload)
            ->assertCreated()
            ->assertJsonPath('data.subtotal', 24000)
            ->assertJsonPath('data.total_amount', 21000)
            ->assertJsonPath('data.change_amount', 29000)
            ->assertJsonPath('data.items.0.unit_price', 12000)
            ->json('data.id');

        $this->callApi('POST', '/api/transactions', $token, $payload)->assertOk()->assertJsonPath('data.id', $invoice);
        $this->callApi('POST', '/api/transactions', $token, array_replace($payload, ['paid_amount' => 60000]))->assertConflict();
        $this->assertDatabaseCount('transactions', 1);
        $this->assertDatabaseCount('detail_transactions', 1);
        $this->assertSame(28, (int) DB::table('stock')->where('product_id', $product->id)->sum('stock'));
    }

    public function test_invalid_checkout_does_not_change_stock_or_save_an_invoice(): void
    {
        $token = $this->login();
        $product = DB::table('products')->where('title', 'Roti Bakar Cokelat')->first();
        $payload = [
            'items' => [['product_id' => $product->id, 'qty' => 6]],
            'discount' => 0,
            'paid_amount' => 50000,
            'payment_method' => 'TUNAI',
        ];

        $this->callApi('POST', '/api/transactions', $token, $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('items');

        $payload['items'][0]['qty'] = 1;
        $this->callApi('POST', '/api/transactions', $token, [...$payload, 'subtotal' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('subtotal');
        $this->callApi('POST', '/api/transactions', $token, [...$payload, 'discount' => 8001])
            ->assertUnprocessable()->assertJsonValidationErrors('discount');
        $this->callApi('POST', '/api/transactions', $token, [...$payload, 'paid_amount' => 7999])
            ->assertUnprocessable()->assertJsonValidationErrors('paid_amount');
        $this->callApi('POST', '/api/transactions', $token, [...$payload, 'payment_method' => 'QRIS'])
            ->assertUnprocessable()->assertJsonValidationErrors('paid_amount');

        $this->assertDatabaseCount('transactions', 0);
        $this->assertDatabaseCount('detail_transactions', 0);
        $this->assertSame(5, (int) DB::table('stock')->where('product_id', $product->id)->sum('stock'));
    }

    public function test_history_filters_dates_and_only_returns_the_cashiers_invoices(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 17)->setTime(0, 5));
        $token = $this->login();
        $product = DB::table('products')->where('title', 'Air Mineral')->first();
        $invoice = $this->callApi('POST', '/api/transactions', $token, [
            'items' => [['product_id' => $product->id, 'qty' => 1]],
            'discount' => 0,
            'paid_amount' => 3000,
            'payment_method' => 'QRIS',
        ])->assertCreated()->json('data.id');

        $this->callApi('GET', '/api/transactions?date=2026-12-16', $token)->assertJsonCount(0, 'data');
        $this->callApi('GET', '/api/transactions?date=2026-12-17', $token)->assertJsonCount(1, 'data');
        $this->callApi('GET', '/api/transactions?start_date=2026-12-17&end_date=2026-12-18', $token)->assertJsonCount(1, 'data');
        $this->callApi('GET', '/api/transactions?start_date=2026-12-18&end_date=2026-12-17', $token)->assertUnprocessable();
        $this->callApi('GET', '/api/transactions/'.$invoice, $token)->assertJsonPath('data.items.0.product.title', 'Air Mineral');

        $other = User::factory()->create()->createToken('other')->plainTextToken;
        $this->callApi('GET', '/api/transactions', $other)->assertJsonCount(0, 'data');
        $this->callApi('GET', '/api/transactions/'.$invoice, $other)->assertNotFound();
    }

    private function login(): string
    {
        return $this->postJson('/api/login', ['username' => 'kasir1', 'password' => 'KantinKu123!'])
            ->assertOk()->json('token');
    }

    private function callApi(string $method, string $url, string $token, array $data = []): TestResponse
    {
        Auth::forgetGuards();

        return $this->json($method, $url, $data, ['Authorization' => 'Bearer '.$token]);
    }
}
