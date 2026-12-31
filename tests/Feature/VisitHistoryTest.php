<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use App\Models\VisitHistory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class VisitHistoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_visit_history(): void
    {
        $media = Media::create([
            'title' => 'Attack on Titan',
            'type' => 'anime',
            'genre' => 'Action',
            'year' => 2013,
        ]);

        $this->getJson('/api/history')->assertStatus(401);
        $this->postJson('/api/history', ['media_id' => $media->id])->assertStatus(401);
        $this->deleteJson("/api/history/{$media->id}")->assertStatus(401);
    }

    public function test_recording_and_revisiting_media_updates_timestamp_and_orders_newest_first_without_duplicates(): void
    {
        $user = User::factory()->create();
        $token = auth('api')->login($user);

        $mediaA = Media::create(['title' => 'Media A', 'type' => 'anime', 'genre' => 'Action', 'year' => 2020]);
        $mediaB = Media::create(['title' => 'Media B', 'type' => 'manga', 'genre' => 'Drama', 'year' => 2021]);

        Carbon::setTestNow('2026-12-31 10:00:00');
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/history', ['media_id' => $mediaA->id])
            ->assertStatus(201);

        Carbon::setTestNow('2026-12-31 10:05:00');
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/history', ['media_id' => $mediaB->id])
            ->assertStatus(201);

        // Revisit Media A at a later time (client-sent visited_at must be ignored)
        Carbon::setTestNow('2026-12-31 10:10:00');
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/history', [
                'media_id' => $mediaA->id,
                'visited_at' => '2000-01-01 00:00:00',
            ])
            ->assertStatus(200);

        Carbon::setTestNow();

        $this->assertSame(2, VisitHistory::where('user_id', $user->id)->count());

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/history')
            ->assertStatus(200);

        $data = $response->json('data');
        $this->assertCount(2, $data);
        $this->assertSame($mediaA->id, $data[0]['media_id']);
        $this->assertSame($mediaB->id, $data[1]['media_id']);
        $this->assertStringStartsWith('2026-12-31T10:10:00', $data[0]['visited_at']);
    }

    public function test_user_can_only_view_and_delete_their_own_visit_history(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();
        $tokenA = auth('api')->login($userA);
        $tokenB = auth('api')->login($userB);

        $media = Media::create(['title' => 'Naruto', 'type' => 'anime', 'genre' => 'Action', 'year' => 2002]);

        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->postJson('/api/history', ['media_id' => $media->id])
            ->assertStatus(201);

        // User B sees empty history
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->getJson('/api/history')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        // User B cannot delete User A's history
        $this->withHeader('Authorization', "Bearer {$tokenB}")
            ->deleteJson("/api/history/{$media->id}")
            ->assertStatus(404);

        // User A's history is still intact
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/history')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        // User A can delete their own history
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->deleteJson("/api/history/{$media->id}")
            ->assertStatus(200);

        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/history')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');
    }
}
