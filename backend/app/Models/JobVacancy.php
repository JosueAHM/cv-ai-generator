<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JobVacancy extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'company',
        'raw_description',
        'source_file',
    ];

    public function jobAnalyses(): HasMany
    {
        return $this->hasMany(JobAnalysis::class);
    }
}
