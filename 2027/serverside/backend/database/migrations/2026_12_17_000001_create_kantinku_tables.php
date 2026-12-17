<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('title', 100);
            $table->foreignId('user_id')->constrained();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('title', 150);
            $table->unsignedInteger('unit_price');
            $table->foreignId('category_id')->constrained();
            $table->foreignId('user_id')->constrained();
            $table->date('created_date');
            $table->boolean('is_deleted')->default(false);
        });

        Schema::create('stock', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained();
            $table->integer('stock');
            $table->date('date');
            $table->index(['product_id', 'date']);
        });

        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_code', 50)->unique();
            $table->foreignId('user_id')->constrained();
            $table->uuid('request_id')->nullable();
            $table->unsignedBigInteger('subtotal');
            $table->unsignedBigInteger('discount');
            $table->unsignedBigInteger('total_amount');
            $table->unsignedBigInteger('paid_amount');
            $table->unsignedBigInteger('change_amount');
            $table->enum('payment_method', ['TUNAI', 'QRIS']);
            $table->dateTime('transaction_date');
            $table->unique(['user_id', 'request_id']);
            $table->index(['user_id', 'transaction_date', 'id']);
        });

        Schema::create('detail_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transaction_id')->constrained();
            $table->foreignId('product_id')->constrained();
            $table->unsignedInteger('qty');
            $table->unsignedInteger('unit_price');
            $table->unsignedBigInteger('discount')->default(0);
            $table->unsignedBigInteger('subtotal');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_transactions');
        Schema::dropIfExists('transactions');
        Schema::dropIfExists('stock');
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
    }
};
