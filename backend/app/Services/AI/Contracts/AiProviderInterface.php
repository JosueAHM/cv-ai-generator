<?php

namespace App\Services\AI\Contracts;

interface AiProviderInterface
{
    public function generateJson(string $apiKey, string $model, string $prompt, float $temperature = 0.2): array;

    public function extractTextFromImage(string $apiKey, string $model, string $base64Image, string $mimeType, string $prompt): string;

    public function testConnection(string $apiKey, string $model): array;

    public function listModels(string $apiKey): array;
}
