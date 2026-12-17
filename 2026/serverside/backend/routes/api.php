<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\OfficerController;
use App\Http\Controllers\SocietyController;
use App\Models\Regional;
use Illuminate\Support\Facades\Route;

Route::get('/regionals', fn () => Regional::orderBy('province')->orderBy('district')->get());
Route::middleware('throttle:8,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware('role:society')->group(function () {
        Route::get('/society/dashboard', [SocietyController::class, 'dashboard']);
        Route::get('/society/spots', [SocietyController::class, 'spots']);
        Route::post('/society/requests', [SocietyController::class, 'store']);
    });

    Route::prefix('officer')->middleware('role:officer')->group(function () {
        Route::get('/requests', [OfficerController::class, 'index']);
        Route::patch('/requests/{vaccination}', [OfficerController::class, 'update']);
    });
});
