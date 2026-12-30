<?php

namespace App\Http\Resources;

use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'type' => $this->type,
            'genre' => $this->genre,
            'year' => $this->year,
            // [MODUL 5 - FILE UPLOAD] URL publik thumbnail yang bisa dibuka di browser
            'thumbnail_url' => $this->thumbnailUrl(),
            // [MODUL 5 - CREATOR STUDIO] Info creator pembuat konten
            'creator' => $this->whenLoaded('creator', fn () => $this->creator ? [
                'id' => $this->creator->id,
                'name' => $this->creator->name,
            ] : null),
            'users' => UserResource::collection($this->whenLoaded('users')),
        ];
    }
}
