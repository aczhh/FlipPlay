<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VisitHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'media_id' => $this->media_id,
            'visited_at' => $this->visited_at?->toIso8601String(),
            'media' => new MediaResource($this->whenLoaded('media')),
        ];
    }
}
