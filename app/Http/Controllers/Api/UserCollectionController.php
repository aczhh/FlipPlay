<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Media;
use Illuminate\Http\Request;

/**
 * Koleksi media milik user (dari Modul 4).
 *
 * [MODUL 5] Sekarang menjadi PROTECTED route (auth:api).
 * User tidak lagi dikirim lewat URL (/users/{user}/collection), tetapi diambil
 * dari token JWT -> auth('api')->user(). Jadi user hanya bisa mengelola koleksinya sendiri.
 */
class UserCollectionController extends Controller
{
    public function index()
    {
        $user = auth('api')->user()->load('media');

        return response()->json([
            'message' => 'Berhasil mengambil koleksi user',
            'data' => new UserResource($user),
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'media_id' => ['required', 'exists:media,id'],
        ]);

        $user = auth('api')->user();

        if ($user->media()->where('media_id', $request->media_id)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi kamu',
            ], 422);
        }

        $user->media()->attach($request->media_id);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi',
        ], 201);
    }

    public function destroy(Media $media)
    {
        $user = auth('api')->user();

        if (! $user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi kamu',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi',
        ]);
    }
}
