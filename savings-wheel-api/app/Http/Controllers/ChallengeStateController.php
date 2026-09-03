<?php

namespace App\Http\Controllers;

use App\Models\ChallengeState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChallengeStateController extends Controller
{
    private const STATE_KEY = 'default';

    public function show(): JsonResponse
    {
        $record = ChallengeState::query()->where('key', self::STATE_KEY)->first();

        return $this->apiResponse([
            'state' => $record?->state,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'state' => ['required', 'array'],
            'state.completedDays' => ['required', 'array'],
            'state.dayData' => ['required', 'array'],
            'state.currentDay' => ['required', 'integer', 'min:1', 'max:101'],
            'state.usedNumbers' => ['required', 'array'],
            'state.wheelOptions' => ['required', 'array', 'min:2'],
        ]);

        $record = ChallengeState::query()->updateOrCreate(
            ['key' => self::STATE_KEY],
            ['state' => $validated['state']],
        );

        return $this->apiResponse([
            'state' => $record->state,
        ]);
    }

    public function destroy(): JsonResponse
    {
        ChallengeState::query()->where('key', self::STATE_KEY)->delete();

        return $this->apiResponse([
            'state' => null,
        ]);
    }

    private function apiResponse(array $payload, int $status = 200): JsonResponse
    {
        return response()
            ->json($payload, $status)
            ->withHeaders($this->corsHeaders());
    }

    public static function corsHeaders(): array
    {
        return [
            'Access-Control-Allow-Origin' => '*',
            'Access-Control-Allow-Methods' => 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers' => 'Content-Type, X-Requested-With',
        ];
    }
}
