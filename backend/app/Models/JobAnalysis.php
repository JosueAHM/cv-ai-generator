<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class JobAnalysis extends Model
{
    use HasFactory;

    protected $fillable = [
        'resume_id',
        'job_vacancy_id',
        'match_score',
        'strengths',
        'gaps',
        'recommendations',
    ];

    protected function casts(): array
    {
        return [
            'match_score' => 'integer',
            'strengths' => 'array',
            'gaps' => 'array',
            'recommendations' => 'array',
        ];
    }

    public function resume(): BelongsTo
    {
        return $this->belongsTo(Resume::class);
    }

    public function jobVacancy(): BelongsTo
    {
        return $this->belongsTo(JobVacancy::class);
    }

    public function tailoredResume(): HasOne
    {
        return $this->hasOne(TailoredResume::class);
    }
}
