<?php

namespace App\Http\Controllers;

use App\Http\Requests\RegisterSocietyRequest;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterSocietyRequest $request): JsonResponse
    {
        $data = $request->validated();

        try {
            DB::transaction(function () use ($data) {
                $user = User::create([
                    'login_id' => $data['id_card_number'],
                    'name' => $data['name'],
                    'password' => $data['password'],
                    'role' => 'society',
                ]);

                $user->society()->create(Arr::only($data, ['born_date', 'gender', 'address', 'regional_id']));
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['id_card_number' => 'This ID card number is already registered.']);
        }

        return response()->json(['message' => 'Registration complete. You can now log in.'], 201);
    }

    public function login(Request $request): JsonResponse
    {
        abort_unless($request->hasSession(), 400, 'Login requires a first-party SPA session.');

        $credentials = $request->validate([
            'login_id' => ['required', 'string', 'max:64'],
            'password' => ['required', 'string', 'max:72'],
        ]);

        if (! Auth::guard('web')->attempt($credentials + ['role' => ['society', 'officer']])) {
            throw ValidationException::withMessages(['login_id' => 'The ID card number, username, or password is incorrect.']);
        }

        $request->session()->regenerate();

        return $this->me($request);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()->only(['id', 'name', 'role'])]);
    }

    public function logout(Request $request): Response
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
