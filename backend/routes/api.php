<?php

use App\Http\Controllers\Api\AiSettingsController;
use App\Http\Controllers\Api\JobFitAnalysisController;
use App\Http\Controllers\Api\ResumeController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Rutas de JobFit AI
Route::prefix('v1')->group(function () {
    Route::get('/settings/ai', [AiSettingsController::class, 'show']);
    Route::put('/settings/ai', [AiSettingsController::class, 'update']);
    Route::delete('/settings/ai', [AiSettingsController::class, 'destroy']);
    Route::post('/settings/ai/test', [AiSettingsController::class, 'test']);
    Route::post('/settings/ai/models', [AiSettingsController::class, 'models']);

    Route::get('/resumes', [ResumeController::class, 'index']);
    Route::post('/resumes/parse', [ResumeController::class, 'parseCv']);
    Route::post('/resumes', [ResumeController::class, 'store']);
    Route::get('/resumes/{resume}', [ResumeController::class, 'show']);
    Route::get('/resumes/{resume}/photo', [ResumeController::class, 'showPhoto']);
    Route::post('/resumes/{resume}/photo', [ResumeController::class, 'uploadPhoto']);
    Route::delete('/resumes/{resume}/photo', [ResumeController::class, 'deletePhoto']);
    Route::get('/resumes/{resume}/pdf', [ResumeController::class, 'downloadHarvardPdf']);
    Route::put('/resumes/{resume}', [ResumeController::class, 'update']);
    Route::delete('/resumes/{resume}', [ResumeController::class, 'destroy']);
    Route::post('/analyze-job', [JobFitAnalysisController::class, 'analyze']);
    Route::get('/tailored-resumes/{tailoredResume}/pdf', [JobFitAnalysisController::class, 'downloadHarvardPdf']);
    Route::post('/tailored-resumes/{tailoredResume}/email', [JobFitAnalysisController::class, 'generateCoverEmail']);
});
