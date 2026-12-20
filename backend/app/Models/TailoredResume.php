<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TailoredResume extends Model
{
    use HasFactory;

    protected $fillable = [
        'job_analysis_id',
        'content',
        'summary_optimized',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array',
        ];
    }

    public function jobAnalysis(): BelongsTo
    {
        return $this->belongsTo(JobAnalysis::class);
    }
}
