<?php

use App\Http\Controllers\ChallengeStateController;
use Illuminate\Support\Facades\Route;

Route::options('/{any}', function () {
    return response('', 204)->withHeaders(ChallengeStateController::corsHeaders());
})->where('any', '.*');

Route::get('/challenge', [ChallengeStateController::class, 'show']);
Route::match(['put', 'post'], '/challenge', [ChallengeStateController::class, 'update']);
Route::delete('/challenge', [ChallengeStateController::class, 'destroy']);
