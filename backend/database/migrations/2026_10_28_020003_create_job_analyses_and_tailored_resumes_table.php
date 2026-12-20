<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('job_analyses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('resume_id')->constrained()->cascadeOnDelete();
            $table->foreignId('job_vacancy_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('match_score');
            $table->json('strengths');
            $table->json('gaps');
            $table->json('recommendations')->nullable();
            $table->timestamps();
        });

        Schema::create('tailored_resumes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('job_analysis_id')->constrained()->cascadeOnDelete();
            $table->json('content');
            $table->text('summary_optimized')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tailored_resumes');
        Schema::dropIfExists('job_analyses');
    }
};
