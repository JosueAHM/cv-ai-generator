<?php

namespace App\Services\AI\Providers;

use App\Services\AI\Concerns\ParsesJsonResponse;
use App\Services\AI\Contracts\AiProviderInterface;
use Exception;
use Illuminate\Support\Facades\Http;

class GeminiProvider implements AiProviderInterface
{
    use ParsesJsonResponse;

    private const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

    public function generateJson(string $apiKey, string $model, string $prompt, float $temperature = 0.2): array
    {
        $modelsToTry = array_values(array_unique([
            $model,
            'gemini-2.5-flash',
            'gemini-2.5-flash-lite',
            'gemini-flash-latest',
        ]));

        $lastError = 'No se pudo conectar con los modelos de Gemini disponibles.';

        foreach ($modelsToTry as $candidateModel) {
            $endpoint = self::BASE_URL . "/models/{$candidateModel}:generateContent?key={$apiKey}";

            try {
                $response = Http::withHeaders([
                    'Content-Type' => 'application/json',
                ])->timeout(45)->post($endpoint, [
                    'contents' => [
                        ['parts' => [['text' => $prompt]]],
                    ],
                    'generationConfig' => [
                        'response_mime_type' => 'application/json',
                        'temperature' => $temperature,
                    ],
                ]);

                if ($response->successful()) {
                    $textResponse = $response->json('candidates.0.content.parts.0.text');
                    $parsed = $this->decodeJsonText($textResponse);
                    if (is_array($parsed)) {
                        return $parsed;
                    }
                    $lastError = "Modelo {$candidateModel}: la respuesta no devolvió un JSON válido.";
                    continue;
                }

                $status = $response->status();
                $errorMsg = $response->json('error.message') ?? $response->body();
                $lastError = "Modelo {$candidateModel} (HTTP {$status}): {$errorMsg}";

                if (in_array($status, [503, 429, 404], true)) {
                    continue;
                }

                throw new Exception($lastError);
            } catch (Exception $e) {
                $lastError = $e->getMessage();
                continue;
            }
        }

        throw new Exception('Error en la API de Gemini: ' . $lastError);
    }

    public function extractTextFromImage(string $apiKey, string $model, string $base64Image, string $mimeType, string $prompt): string
    {
        $modelsToTry = array_values(array_unique([
            $model,
            'gemini-2.5-flash',
            'gemini-2.5-flash-lite',
            'gemini-flash-latest',
        ]));

        $lastError = 'No se pudo procesar la imagen con los modelos disponibles.';

        foreach ($modelsToTry as $candidateModel) {
            $endpoint = self::BASE_URL . "/models/{$candidateModel}:generateContent?key={$apiKey}";

            try {
                $response = Http::withHeaders([
                    'Content-Type' => 'application/json',
                ])->timeout(60)->post($endpoint, [
                    'contents' => [
                        [
                            'parts' => [
                                ['text' => $prompt],
                                [
                                    'inline_data' => [
                                        'mime_type' => $mimeType,
                                        'data' => $base64Image,
                                    ],
                                ],
                            ],
                        ],
                    ],
                ]);

                if ($response->successful()) {
                    $text = $response->json('candidates.0.content.parts.0.text');
                    if (is_string($text) && trim($text) !== '') {
                        return trim($text);
                    }
                }

                $status = $response->status();
                $errorMsg = $response->json('error.message') ?? $response->body();
                $lastError = "Modelo {$candidateModel} (HTTP {$status}): {$errorMsg}";

                if (in_array($status, [503, 429, 404], true)) {
                    continue;
                }

                throw new Exception($lastError);
            } catch (Exception $e) {
                $lastError = $e->getMessage();
                continue;
            }
        }

        throw new Exception('Error al extraer texto de la imagen: ' . $lastError);
    }

    public function testConnection(string $apiKey, string $model): array
    {
        $endpoint = self::BASE_URL . "/models/{$model}:generateContent?key={$apiKey}";

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
            ])->timeout(15)->post($endpoint, [
                'contents' => [
                    ['parts' => [['text' => 'Responde únicamente con OK.']]],
                ],
                'generationConfig' => [
                    'maxOutputTokens' => 10,
                    'temperature' => 0,
                ],
            ]);

            if ($response->successful()) {
                return [
                    'ok' => true,
                    'status' => 200,
                    'provider' => 'gemini',
                    'model' => $model,
                    'message' => "Conexión exitosa con el modelo {$model}.",
                ];
            }

            $status = $response->status();
            $errorMsg = $response->json('error.message') ?? 'Error al comunicarse con Gemini.';

            $message = match (true) {
                in_array($status, [400, 401, 403], true) => "La clave de API fue rechazada por Gemini (HTTP {$status}): {$errorMsg}",
                $status === 404 => "El modelo '{$model}' no está disponible (HTTP 404): {$errorMsg}",
                $status === 429 => "Se alcanzó el límite de cuota o peticiones de Gemini (HTTP 429): {$errorMsg}",
                default => "Error de Gemini (HTTP {$status}): {$errorMsg}",
            };

            return [
                'ok' => false,
                'status' => $status,
                'provider' => 'gemini',
                'model' => $model,
                'message' => $message,
            ];
        } catch (Exception $e) {
            return [
                'ok' => false,
                'status' => 500,
                'provider' => 'gemini',
                'model' => $model,
                'message' => 'No se pudo conectar con la API de Gemini: ' . $e->getMessage(),
            ];
        }
    }

    public function listModels(string $apiKey): array
    {
        try {
            $models = [];
            $pageToken = null;
            $pages = 0;

            do {
                $query = [
                    'key' => $apiKey,
                    'pageSize' => 100,
                ];
                if ($pageToken !== null && $pageToken !== '') {
                    $query['pageToken'] = $pageToken;
                }

                $response = Http::timeout(15)->get(self::BASE_URL . '/models', $query);

                if (!$response->successful()) {
                    $status = $response->status();
                    $errorMsg = $response->json('error.message') ?? 'No se pudieron consultar los modelos de Gemini.';
                    $message = match (true) {
                        in_array($status, [400, 401, 403], true) => "La clave de API fue rechazada por Gemini (HTTP {$status}): {$errorMsg}",
                        $status === 429 => "Se alcanzó el límite de peticiones de Gemini (HTTP 429): {$errorMsg}",
                        default => "Error de Gemini al listar modelos (HTTP {$status}): {$errorMsg}",
                    };

                    return [
                        'ok' => false,
                        'status' => $status,
                        'provider' => 'gemini',
                        'models' => [],
                        'count' => 0,
                        'message' => $message,
                    ];
                }

                $items = $response->json('models', []);
                foreach ($items as $item) {
                    $methods = $item['supportedGenerationMethods'] ?? [];
                    if (!is_array($methods) || !in_array('generateContent', $methods, true)) {
                        continue;
                    }

                    $rawName = (string) ($item['name'] ?? '');
                    $id = preg_replace('/^models\//', '', $rawName);
                    if ($id === '' || preg_match('/(embedding|aqa|imagen|veo|tts|lyria)/i', $id)) {
                        continue;
                    }

                    $displayName = trim((string) ($item['displayName'] ?? ''));
                    $models[$id] = [
                        'id' => $id,
                        'name' => $displayName !== '' ? $displayName : $id,
                        'description' => $item['description'] ?? null,
                    ];
                }

                $pageToken = $response->json('nextPageToken');
                $pages++;
            } while ($pageToken && $pages < 3);

            $modelList = array_values($models);
            usort($modelList, function (array $a, array $b): int {
                $scoreA = $this->modelPriorityScore($a['id']);
                $scoreB = $this->modelPriorityScore($b['id']);
                if ($scoreA !== $scoreB) {
                    return $scoreB <=> $scoreA;
                }

                return strcmp($a['id'], $b['id']);
            });

            return [
                'ok' => true,
                'status' => 200,
                'provider' => 'gemini',
                'models' => $modelList,
                'count' => count($modelList),
                'message' => 'Modelos de Gemini consultados correctamente.',
            ];
        } catch (Exception $e) {
            return [
                'ok' => false,
                'status' => 500,
                'provider' => 'gemini',
                'models' => [],
                'count' => 0,
                'message' => 'No se pudo consultar la lista de modelos de Gemini: ' . $e->getMessage(),
            ];
        }
    }

    private function modelPriorityScore(string $id): int
    {
        return match (true) {
            str_starts_with($id, 'gemini-2.5') => 40,
            str_starts_with($id, 'gemini-2.0') => 30,
            str_contains($id, 'latest') => 20,
            str_starts_with($id, 'gemini-') => 10,
            default => 0,
        };
    }
}
