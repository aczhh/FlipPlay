<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;


class CreatorMediaController extends Controller
{
    private const THUMBNAIL_FOLDER = 'thumbnails';

    public function index()
    {
        $media = auth('api')->user()->createdMedia()->latest()->get();

        return MediaResource::collection($media)->additional([
            'message' => 'Berhasil mengambil konten milik creator',
        ]);
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->validated();

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail'] = $request->file('thumbnail')->store(self::THUMBNAIL_FOLDER, 'public');
        }

        $media = auth('api')->user()->createdMedia()->create($data);

        return (new MediaResource($media->load('creator')))
            ->additional(['message' => 'Konten berhasil ditambahkan'])
            ->response()
            ->setStatusCode(201);
    }

    public function show(string $id)
    {
        $media = $this->findOwnedMedia($id);

        return (new MediaResource($media->load('creator')))->additional([
            'message' => 'Berhasil mengambil detail konten',
        ]);
    }

    public function update(UpdateMediaRequest $request, string $id)
    {
        $media = $this->findOwnedMedia($id);
        $data = $request->validated();

        if ($request->hasFile('thumbnail')) {
            $this->deleteThumbnail($media);
            $data['thumbnail'] = $request->file('thumbnail')->store(self::THUMBNAIL_FOLDER, 'public');
        }

        $media->update($data);

        return (new MediaResource($media->load('creator')))->additional([
            'message' => 'Konten berhasil diperbarui',
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $media = $this->findOwnedMedia($id);

        $this->deleteThumbnail($media);
        $media->delete();

        return response()->json([
            'message' => 'Konten berhasil dihapus',
        ]);
    }


    private function findOwnedMedia(string $id): Media
    {
        $media = Media::findOrFail($id);

        abort_if(
            (int) $media->creator_id !== (int) auth('api')->id(),
            403,
            'Kamu tidak memiliki akses ke konten ini karena bukan milikmu'
        );

        return $media;
    }

    private function deleteThumbnail(Media $media): void
    {
        if ($media->thumbnail) {
            Storage::disk('public')->delete($media->thumbnail);
        }
    }
}
