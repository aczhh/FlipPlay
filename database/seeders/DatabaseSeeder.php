<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class Databaseer extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // [MODUL 5 - RBAC] Akun CREATOR hanya dibuat lewat seeder (tidak bisa lewat register)
        $creator = User::factory()->create([
            'name' => 'Creator FlipPlay',
            'email' => 'creator@flipplay.com',
            'password' => 'password123',
            'role' => User::ROLE_CREATOR,
        ]);

        // Creator kedua, untuk menguji akses konten milik creator lain (harus 403)
        User::factory()->create([
            'name' => 'Creator Lain',
            'email' => 'creator2@flipplay.com',
            'password' => 'password123',
            'role' => User::ROLE_CREATOR,
        ]);

        // Akun USER biasa (role default)
        User::factory()->create([
            'name' => 'User FlipPlay',
            'email' => 'user@flipplay.com',
            'password' => 'password123',
            'role' => User::ROLE_USER,
        ]);

        // Contoh konten awal milik creator pertama
        $creator->createdMedia()->createMany([
            ['title' => 'Attack on Titan', 'type' => 'anime', 'genre' => 'Action', 'year' => 2013],
            ['title' => 'Solo Leveling', 'type' => 'manhwa', 'genre' => 'Fantasy', 'year' => 2018],
            ['title' => 'One Piece', 'type' => 'manga', 'genre' => 'Adventure', 'year' => 1997],
        ]);
    }
}
