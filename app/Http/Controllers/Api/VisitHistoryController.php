<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VisitHistoryResource;
use App\Models\Media;
use App\Models\VisitHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class VisitHistoryController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $user = auth('api')->user();

        $histories = VisitHistory::with(['media.creator'])
            ->where('user_id', $user->id)
            ->orderByDesc('visited_at')
            ->orderByDesc('id')
            ->get()
            ->unique('media_id')
            ->values();

        return VisitHistoryResource::collection($histories)
            ->additional([
                'message' => 'Berhasil mengambil riwayat kunjungan',
            ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'media_id' => ['required', 'integer', 'exists:media,id'],
        ]);

        $user = auth('api')->user();

        $history = VisitHistory::updateOrCreate(
            [
                'user_id' => $user->id,
                'media_id' => (int) $validated['media_id'],
            ],
            [
                'visited_at' => now(),
            ]
        );

        $history->load('media.creator');

        return (new VisitHistoryResource($history))
            ->additional([
                'message' => 'Kunjungan media berhasil dicatat',
            ])
            ->response()
            ->setStatusCode($history->wasRecentlyCreated ? 201 : 200);
    }

    public function destroy(Media $media): JsonResponse
    {
        $user = auth('api')->user();

        $history = VisitHistory::where('user_id', $user->id)
            ->where('media_id', $media->id)
            ->first();

        if (! $history) {
            return response()->json([
                'message' => 'Riwayat kunjungan tidak ditemukan',
            ], 404);
        }

        $history->delete();

        return response()->json([
            'message' => 'Riwayat kunjungan berhasil dihapus',
        ]);
    }

    public function clear(): JsonResponse
    {
        $user = auth('api')->user();

        VisitHistory::where('user_id', $user->id)->delete();

        return response()->json([
            'message' => 'Seluruh riwayat kunjungan berhasil dihapus',
        ]);
    }
}
