<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * [MODUL 5 - CREATOR STUDIO & FILE UPLOAD]
 * - creator_id : siapa creator yang membuat konten media ini.
 * - thumbnail  : path file gambar yang disimpan di disk "public"
 *                (contoh: thumbnails/abc123.jpg).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->foreignId('creator_id')->nullable()->after('id')
                ->constrained('users')->nullOnDelete();
            $table->string('thumbnail')->nullable()->after('year');
        });
    }

    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->dropConstrainedForeignId('creator_id');
            $table->dropColumn('thumbnail');
        });
    }
};
