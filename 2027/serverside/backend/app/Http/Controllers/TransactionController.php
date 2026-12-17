<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TransactionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $start = $filters['date'] ?? $filters['start_date'] ?? null;
        $end = $filters['date'] ?? $filters['end_date'] ?? null;

        if ($start && $end && $end < $start) {
            throw ValidationException::withMessages(['end_date' => 'Tanggal akhir harus sama atau setelah tanggal awal.']);
        }

        $sales = Sale::where('user_id', $request->user()->id)->with('cashier:id,nama,username');

        if ($start) {
            $sales->where('transaction_date', '>=', $start.' 00:00:00');
        }

        if ($end) {
            $sales->where('transaction_date', '<', CarbonImmutable::parse($end)->addDay()->startOfDay());
        }

        return response()->json($sales->orderByDesc('transaction_date')->orderByDesc('id')->paginate(20));
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $sale = Sale::where('user_id', $request->user()->id)->findOrFail($id);

        return $this->invoice($sale);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'request_id' => ['nullable', 'uuid'],
            'items' => ['required', 'array', 'list', 'min:1', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'min:1', 'distinct'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:10000'],
            'subtotal' => ['sometimes', 'integer', 'min:0', 'max:9007199254740991'],
            'discount' => ['required', 'integer', 'min:0', 'max:9007199254740991'],
            'paid_amount' => ['required', 'integer', 'min:0', 'max:9007199254740991'],
            'payment_method' => ['required', 'in:TUNAI,QRIS'],
        ]);

        $sale = DB::transaction(fn () => $this->recordSale($request->user(), $data), 3);

        return $this->invoice($sale, $sale->wasRecentlyCreated ? 201 : 200);
    }

    private function recordSale(User $cashier, array $data): Sale
    {
        $requestId = $data['request_id'] ?? null;
        $quantities = collect($data['items'])->mapWithKeys(fn (array $line) => [
            (int) $line['product_id'] => (int) $line['qty'],
        ])->sortKeys();

        if ($requestId) {
            User::whereKey($cashier->id)->lockForUpdate()->firstOrFail();
        }

        // Lock before the first consistent read so MySQL sees stock committed by the previous checkout.
        $products = Product::whereKey($quantities->keys()->all())
            ->orderBy('products.id')->lockForUpdate()->get()->keyBy('id');

        if ($requestId) {
            $saved = Sale::where('user_id', $cashier->id)->where('request_id', $requestId)->first();
            if ($saved) {
                $savedQuantities = $saved->items()->pluck('qty', 'product_id')->map(fn ($qty) => (int) $qty)->sortKeys();

                abort_unless(
                    $quantities->all() === $savedQuantities->all()
                    && $saved->discount == $data['discount']
                    && $saved->paid_amount == $data['paid_amount']
                    && $saved->payment_method === $data['payment_method'],
                    409,
                    'Permintaan ini sudah dipakai untuk pembayaran lain.'
                );

                return $saved;
            }
        }

        if ($products->count() !== $quantities->count() || $products->contains('is_deleted', true)) {
            throw ValidationException::withMessages(['items' => 'Ada produk yang sudah tidak tersedia.']);
        }

        $balances = StockMovement::whereIn('product_id', $products->keys())
            ->selectRaw('product_id, SUM(stock) AS balance')
            ->groupBy('product_id')->pluck('balance', 'product_id');

        $items = [];
        foreach ($quantities as $id => $qty) {
            $product = $products[$id];

            if (($balances[$id] ?? 0) < $qty) {
                throw ValidationException::withMessages(['items' => "Stok {$product->title} tidak mencukupi."]);
            }

            $items[] = [
                'product_id' => $id,
                'qty' => $qty,
                'unit_price' => $product->unit_price,
                'subtotal' => $product->unit_price * $qty,
            ];
        }

        $subtotal = array_sum(array_column($items, 'subtotal'));
        $discount = (int) $data['discount'];
        $paid = (int) $data['paid_amount'];
        $total = $subtotal - $discount;

        if (isset($data['subtotal']) && (int) $data['subtotal'] !== $subtotal) {
            throw ValidationException::withMessages(['subtotal' => 'Harga produk berubah. Muat ulang daftar produk sebelum membayar.']);
        }

        if ($total < 0) {
            throw ValidationException::withMessages(['discount' => 'Diskon tidak boleh melebihi subtotal.']);
        }

        if ($data['payment_method'] === 'QRIS' && $paid !== $total) {
            throw ValidationException::withMessages(['paid_amount' => 'Nominal QRIS harus sama dengan total bayar.']);
        }

        if ($paid < $total) {
            throw ValidationException::withMessages(['paid_amount' => 'Jumlah pembayaran kurang dari total bayar.']);
        }

        $now = now();
        $sale = Sale::create([
            'user_id' => $cashier->id,
            'invoice_code' => 'INV-'.$now->format('Ymd').'-'.Str::ulid(),
            'request_id' => $requestId,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'total_amount' => $total,
            'paid_amount' => $paid,
            'change_amount' => $paid - $total,
            'payment_method' => $data['payment_method'],
            'transaction_date' => $now,
        ]);

        $sale->items()->createMany($items);

        foreach ($quantities as $id => $qty) {
            $products[$id]->stockMovements()->create(['stock' => -$qty, 'date' => $now->toDateString()]);
        }

        return $sale;
    }

    private function invoice(Sale $sale, int $status = 200): JsonResponse
    {
        return response()->json([
            'data' => $sale->refresh()->load(['cashier:id,nama,username', 'items.product:id,title']),
        ], $status);
    }
}
