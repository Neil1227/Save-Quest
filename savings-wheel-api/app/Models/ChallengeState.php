<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ChallengeState extends Model
{
    protected $fillable = [
        'key',
        'state',
    ];

    protected function casts(): array
    {
        return [
            'state' => 'array',
        ];
    }
}
