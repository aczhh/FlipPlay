<?php

namespace App\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Media extends Model
{
    protected $fillable = [
        'title',
        'type',
        'genre',
        'year',
        'thumbnail', // [MODUL 5 - FILE UPLOAD] path gambar di disk public
    ];

    // User yang menyimpan media ini ke koleksinya - dari Modul 4
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    // [MODUL 5 - CREATOR STUDIO] Creator pembuat konten ini
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    public function visitHistories(): HasMany
    {
        return $this->hasMany(VisitHistory::class);
    }

    // [MODUL 5 - FILE UPLOAD] Ubah path thumbnail menjadi URL publik
    // contoh: thumbnails/abc.jpg -> http://localhost:8000/storage/thumbnails/abc.jpg
    public function thumbnailUrl(): ?string
    {
        return $this->thumbnail
            ? Storage::disk('public')->url($this->thumbnail)
            : null;
    }
}
