<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'username' => ['required', 'string', 'max:100'],
            'password' => ['required', 'string', 'max:255'],
        ]);

        $user = User::where('username', $credentials['username'])->where('role', 'kasir')->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json(['message' => 'Username atau password salah.'], 401);
        }

        $expiresAt = now()->addHours(12);

        return response()->json([
            'success' => true,
            'user' => $user->only(['id', 'nama', 'username']),
            'token' => $user->createToken('kantinku-pos', ['*'], $expiresAt)->plainTextToken,
        ])->header('Cache-Control', 'no-store');
    }

    public function profile(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()->only(['id', 'nama', 'username'])]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Berhasil keluar.']);
    }
}
