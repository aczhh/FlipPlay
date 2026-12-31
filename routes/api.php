<?php

// azzah rafidah
// 202410370110437
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CreatorMediaController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\UserCollectionController;
use App\Http\Controllers\Api\VisitHistoryController;
use Illuminate\Support\Facades\Route;


Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{id}', [MediaController::class, 'show']);


Route::middleware('auth:api')->group(function () {

    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });

    Route::prefix('collection')->group(function () {
        Route::get('/', [UserCollectionController::class, 'index']);
        Route::post('/', [UserCollectionController::class, 'store']);
        Route::delete('/{media}', [UserCollectionController::class, 'destroy']);
    });

    Route::prefix('history')->group(function () {
        Route::get('/', [VisitHistoryController::class, 'index']);
        Route::post('/', [VisitHistoryController::class, 'store']);
        Route::delete('/', [VisitHistoryController::class, 'clear']);
        Route::delete('/{media}', [VisitHistoryController::class, 'destroy']);
    });


    Route::middleware('role:creator')->prefix('creator')->group(function () {
        Route::apiResource('media', CreatorMediaController::class);
    });
});
