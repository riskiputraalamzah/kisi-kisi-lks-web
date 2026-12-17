<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json(['data' => DB::table('categories')->orderBy('title')->get(['id', 'title'])]);
    }

    public function products(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'category_id' => ['nullable', 'integer', 'min:1'],
            'search' => ['nullable', 'string', 'max:150'],
        ]);

        $products = Product::query()->active()
            ->join('categories', 'categories.id', '=', 'products.category_id')
            ->select('products.id', 'products.title', 'products.unit_price', 'products.category_id', 'categories.title as category_title')
            ->withSum('stockMovements as stock', 'stock')
            ->withMax('stockMovements as stock_date', 'date')
            ->withCasts(['stock' => 'integer']);

        if (isset($filters['category_id'])) {
            $products->where('products.category_id', $filters['category_id']);
        }

        if (isset($filters['search'])) {
            $search = strtr(mb_strtolower($filters['search']), ['!' => '!!', '%' => '!%', '_' => '!_']);
            $products->whereRaw("LOWER(products.title) LIKE ? ESCAPE '!'", ["%{$search}%"]);
        }

        return response()->json(['data' => $products->orderBy('products.title')->get()->each(function (Product $product) {
            $product->stock ??= 0;
        })]);
    }

    public function addStock(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'min:1'],
            'stock' => ['required', 'integer', 'min:1', 'max:2147483647'],
            'date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:1000-01-01', 'before_or_equal:today'],
        ]);

        $movement = DB::transaction(function () use ($data) {
            $product = Product::query()->active()->lockForUpdate()->find($data['product_id']);

            if (! $product) {
                throw ValidationException::withMessages(['product_id' => 'Produk sudah tidak tersedia.']);
            }

            return $product->stockMovements()->create([
                'stock' => (int) $data['stock'],
                'date' => $data['date'] ?? today()->toDateString(),
            ]);
        }, 3);

        return response()->json(['message' => 'Stok masuk berhasil dicatat.', 'data' => $movement], 201);
    }
}
