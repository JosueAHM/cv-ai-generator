<?php

namespace App\Services\AI\Providers;

use App\Services\AI\Concerns\ParsesJsonResponse;
use App\Services\AI\Contracts\AiProviderInterface;
use Exception;
use Illuminate\Support\Facades\Http;

class ClaudeProvider implements AiProviderInterface
{
    use ParsesJsonResponse;

    private const BASE_URL = 'https://api.anthropic.com/v1';
    private const ANTHROPIC_VERSION = '2023-06-01';

    public function generateJson(string $apiKey, string $model, string $prompt, float $temperature = 0.2): array
    {
        $response = Http::withHeaders($this->headers($apiKey))
            ->timeout(60)
            ->post(self::BASE_URL . '/messages', [
                'model' => $model,
                'max_tokens' => 4096,
                'temperature' => $temperature,
                'messages' => [
                    ['role' => 'user', 'content' => $prompt],
                ],
            ]);

        if (!$response->successful()) {
            $status = $response->status();
            $errorMsg = $response->json('error.message') ?? $response->body();
            throw new Exception("Error en la API de Claude (HTTP {$status}): {$errorMsg}");
        }

        $text = $this->extractMessagesText($response->json() ?? []);
        $parsed = $this->decodeJsonText($text);

        if (!is_array($parsed)) {
            throw new Exception('La respuesta de Claude no devolvió un JSON válido.');
        }

        return $parsed;
    }

    public function extractTextFromImage(string $apiKey, string $model, string $base64Image, string $mimeType, string $prompt): string
    {
        $normalizedMime = $mimeType === 'image/jpg' ? 'image/jpeg' : $mimeType;

        $response = Http::withHeaders($this->headers($apiKey))
            ->timeout(60)
            ->post(self::BASE_URL . '/messages', [
                'model' => $model,
                'max_tokens' => 4096,
                'messages' => [
                    [
                        'role' => 'user',
                        'content' => [
                            [
                                'type' => 'image',
                                'source' => [
                                    'type' => 'base64',
                                    'media_type' => $normalizedMime,
                                    'data' => $base64Image,
                                ],
                            ],
                            [
                                'type' => 'text',
                                'text' => $prompt,
                            ],
                        ],
                    ],
                ],
            ]);

        if (!$response->successful()) {
            $status = $response->status();
            $errorMsg = $response->json('error.message') ?? $response->body();
            throw new Exception("Error al extraer texto de la imagen con Claude (HTTP {$status}): {$errorMsg}");
        }

        $text = trim($this->extractMessagesText($response->json() ?? []));
        if ($text === '') {
            throw new Exception('Claude no devolvió texto extraído para la imagen.');
        }

        return $text;
    }

    public function testConnection(string $apiKey, string $model): array
    {
        try {
            $response = Http::withHeaders($this->headers($apiKey))
                ->timeout(20)
                ->post(self::BASE_URL . '/messages', [
                    'model' => $model,
                    'max_tokens' => 16,
                    'temperature' => 0,
                    'messages' => [
                        ['role' => 'user', 'content' => 'Responde únicamente con OK.'],
                    ],
                ]);

            if ($response->successful()) {
                return [
                    'ok' => true,
                    'status' => 200,
                    'provider' => 'claude',
                    'model' => $model,
                    'message' => "Conexión exitosa con el modelo {$model}.",
                ];
            }

            $status = $response->status();
            $errorMsg = $response->json('error.message') ?? 'Error al comunicarse con Anthropic Claude.';

            $message = match (true) {
                in_array($status, [401, 403], true) => "La clave de API fue rechazada por Anthropic (HTTP {$status}): {$errorMsg}",
                $status === 404 => "El modelo '{$model}' no está disponible (HTTP 404): {$errorMsg}",
                $status === 429 => "Se alcanzó el límite de cuota o peticiones de Anthropic (HTTP 429): {$errorMsg}",
                default => "Error de Claude (HTTP {$status}): {$errorMsg}",
            };

            return [
                'ok' => false,
                'status' => $status,
                'provider' => 'claude',
                'model' => $model,
                'message' => $message,
            ];
        } catch (Exception $e) {
            return [
                'ok' => false,
                'status' => 500,
                'provider' => 'claude',
                'model' => $model,
                'message' => 'No se pudo conectar con la API de Anthropic Claude: ' . $e->getMessage(),
            ];
        }
    }

    public function listModels(string $apiKey): array
    {
        try {
            $models = [];
            $afterId = null;
            $pages = 0;

            do {
                $query = ['limit' => 100];
                if ($afterId !== null && $afterId !== '') {
                    $query['after_id'] = $afterId;
                }

                $response = Http::withHeaders($this->headers($apiKey))
                    ->timeout(15)
                    ->get(self::BASE_URL . '/models', $query);

                if (!$response->successful()) {
                    $status = $response->status();
                    $errorMsg = $response->json('error.message') ?? 'No se pudieron consultar los modelos de Anthropic.';
                    $message = match (true) {
                        in_array($status, [401, 403], true) => "La clave de API fue rechazada por Anthropic (HTTP {$status}): {$errorMsg}",
                        $status === 429 => "Se alcanzó el límite de peticiones de Anthropic (HTTP 429): {$errorMsg}",
                        default => "Error de Anthropic al listar modelos (HTTP {$status}): {$errorMsg}",
                    };

                    return [
                        'ok' => false,
                        'status' => $status,
                        'provider' => 'claude',
                        'models' => [],
                        'count' => 0,
                        'message' => $message,
                    ];
                }

                $items = $response->json('data', []);
                foreach ($items as $item) {
                    $id = (string) ($item['id'] ?? '');
                    if ($id === '') {
                        continue;
                    }

                    $displayName = trim((string) ($item['display_name'] ?? ''));
                    $models[$id] = [
                        'id' => $id,
                        'name' => $displayName !== '' ? $displayName : $id,
                        'description' => null,
                    ];
                }

                $hasMore = (bool) $response->json('has_more', false);
                $afterId = $hasMore ? $response->json('last_id') : null;
                $pages++;
            } while ($afterId && $pages < 3);

            return [
                'ok' => true,
                'status' => 200,
                'provider' => 'claude',
                'models' => array_values($models),
                'count' => count($models),
                'message' => 'Modelos de Claude consultados correctamente.',
            ];
        } catch (Exception $e) {
            return [
                'ok' => false,
                'status' => 500,
                'provider' => 'claude',
                'models' => [],
                'count' => 0,
                'message' => 'No se pudo consultar la lista de modelos de Anthropic Claude: ' . $e->getMessage(),
            ];
        }
    }

    private function headers(string $apiKey): array
    {
        return [
            'x-api-key' => $apiKey,
            'anthropic-version' => self::ANTHROPIC_VERSION,
            'Content-Type' => 'application/json',
        ];
    }

    private function extractMessagesText(array $json): string
    {
        $chunks = [];
        foreach ($json['content'] ?? [] as $block) {
            if (($block['type'] ?? '') === 'text' && isset($block['text']) && is_string($block['text'])) {
                $chunks[] = $block['text'];
            }
        }

        return implode("\n", $chunks);
    }
}
