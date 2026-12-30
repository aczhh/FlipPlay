<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;

/**
 * Katalog media PUBLIC (bisa diakses tanpa login).
 *
 * [MODUL 5] Method store/update/destroy dipindahkan ke CreatorMediaController
 * (Creator Studio), karena menambah/mengubah/menghapus konten sekarang
 * hanya boleh dilakukan oleh role "creator".
 */
class MediaController extends Controller
{
    public function index(Request $request)
    {
        $query = Media::query()->with('creator');

        if ($request->has('search')) {
            $query->where('title', 'like', '%' . $request->search . '%');
        }

        $media = $query->get();

        return MediaResource::collection($media)
            ->additional([
                'message' => 'Berhasil mengambil semua data media',
            ]);
    }

    public function show(string $id)
    {
        $media = Media::with(['users', 'creator'])->findOrFail($id);

        return (new MediaResource($media))
            ->additional([
                'message' => 'Berhasil mengambil data media',
            ]);
    }
}
