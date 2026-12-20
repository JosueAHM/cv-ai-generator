<?php

namespace App\Services\AI;

use App\Services\AiSettingsService;

/**
 * Wrapper retrocompatible para llamadas existentes a GeminiService.
 * Delega todas las operaciones al orquestador multi-proveedor AiService.
 */
class GeminiService
{
    protected AiService $aiService;

    public function __construct(?AiSettingsService $settingsService = null, ?AiService $aiService = null)
    {
        $this->aiService = $aiService ?? new AiService($settingsService);
    }

    public function analyzeAndAdapt(array $resumeData, string $jobDescription): array
    {
        return $this->aiService->analyzeAndAdapt($resumeData, $jobDescription);
    }

    public function generateCoverEmail(array $resumeData, string $jobDescription, string $tone = 'professional'): array
    {
        return $this->aiService->generateCoverEmail($resumeData, $jobDescription, $tone);
    }

    public function parseResume(string $resumeText): array
    {
        return $this->aiService->parseResume($resumeText);
    }

    public function extractTextFromImage(string $imagePath, string $mimeType): string
    {
        return $this->aiService->extractTextFromImage($imagePath, $mimeType);
    }

    public function testConnection(?string $overrideApiKey = null, ?string $overrideModel = null): array
    {
        return $this->aiService->testConnection(
            AiSettingsService::PROVIDER_GEMINI,
            $overrideApiKey,
            $overrideModel
        );
    }
}
