<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;

/**
 * [MODUL 5 - AUTENTIKASI JWT]
 * Endpoint:
 *  POST /api/auth/register  (public)
 *  POST /api/auth/login     (public)
 *  POST /api/auth/logout    (butuh token)
 *  GET  /api/auth/me        (butuh token)
 */
class AuthController extends Controller
{
    /**
     * Register akun baru.
     * Role selalu "user" (default dari kolom database), tidak bisa dipilih dari request.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create($request->validated());

        $user->refresh();

        return response()->json([
            'message' => 'Registrasi berhasil, silakan login',
            'data' => new UserResource($user),
        ], 201);
    }


    public function login(LoginRequest $request): JsonResponse
    {
        $token = auth('api')->attempt($request->validated());

        if (! $token) {
            return response()->json([
                'message' => 'Email atau password salah',
            ], 401);
        }

        return $this->respondWithToken($token, 'Login berhasil');
    }

    /**
     * Menampilkan data user yang sedang login (berdasarkan token).
     */
    public function me(): JsonResponse
    {
        return response()->json([
            'message' => 'Berhasil mengambil data user yang sedang login',
            'data' => new UserResource(auth('api')->user()),
        ]);
    }

    /**
     * Logout: token dimasukkan ke blacklist sehingga tidak bisa dipakai lagi.
     */
    public function logout(): JsonResponse
    {
        auth('api')->logout();

        return response()->json([
            'message' => 'Logout berhasil, token sudah tidak berlaku',
        ]);
    }

    /**
     * Format respons token supaya konsisten.
     */
    private function respondWithToken(string $token, string $message): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'data' => [
                'access_token' => $token,
                'token_type' => 'bearer',
                'expires_in' => auth('api')->factory()->getTTL() * 60, // dalam detik
                'user' => new UserResource(auth('api')->user()),
            ],
        ]);
    }
}
