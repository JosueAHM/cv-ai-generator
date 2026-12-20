<?php

namespace App\Services\AI\Providers;

use App\Services\AI\Concerns\ParsesJsonResponse;
use App\Services\AI\Contracts\AiProviderInterface;
use Exception;
use Illuminate\Support\Facades\Http;

class OpenAiProvider implements AiProviderInterface
{
    use ParsesJsonResponse;

    private const BASE_URL = 'https://api.openai.com/v1';

    public function generateJson(string $apiKey, string $model, string $prompt, float $temperature = 0.2): array
    {
        $payload = [
            'model' => $model,
            'input' => $prompt,
            'text' => [
                'format' => ['type' => 'json_object'],
            ],
        ];

        if ($this->supportsTemperature($model)) {
            $payload['temperature'] = $temperature;
        }

        $response = Http::withToken($apiKey)
            ->acceptJson()
            ->timeout(60)
            ->post(self::BASE_URL . '/responses', $payload);

        if ($response->status() === 400) {
            $errorMsg = (string) ($response->json('error.message') ?? '');
            if (str_contains(strtolower($errorMsg), 'json_object') || str_contains(strtolower($errorMsg), 'text.format')) {
                unset($payload['text']);
                $response = Http::withToken($apiKey)
                    ->acceptJson()
                    ->timeout(60)
                    ->post(self::BASE_URL . '/responses', $payload);
            }
        }

        if (!$response->successful()) {
            $status = $response->status();
            $errorMsg = $response->json('error.message') ?? $response->body();
            throw new Exception("Error en la API de OpenAI / Codex (HTTP {$status}): {$errorMsg}");
        }

        $text = $this->extractResponsesText($response->json() ?? []);
        $parsed = $this->decodeJsonText($text);

        if (!is_array($parsed)) {
            throw new Exception('La respuesta de OpenAI / Codex no devolvió un JSON válido.');
        }

        return $parsed;
    }

    public function extractTextFromImage(string $apiKey, string $model, string $base64Image, string $mimeType, string $prompt): string
    {
        $payload = [
            'model' => $model,
            'input' => [
                [
                    'role' => 'user',
                    'content' => [
                        ['type' => 'input_text', 'text' => $prompt],
                        ['type' => 'input_image', 'image_url' => "data:{$mimeType};base64,{$base64Image}"],
                    ],
                ],
            ],
        ];

        $response = Http::withToken($apiKey)
            ->acceptJson()
            ->timeout(60)
            ->post(self::BASE_URL . '/responses', $payload);

        if (!$response->successful()) {
            $status = $response->status();
            $errorMsg = $response->json('error.message') ?? $response->body();
            throw new Exception("Error al extraer texto de la imagen con OpenAI / Codex (HTTP {$status}): {$errorMsg}");
        }

        $text = trim($this->extractResponsesText($response->json() ?? []));
        if ($text === '') {
            throw new Exception('OpenAI / Codex no devolvió texto extraído para la imagen.');
        }

        return $text;
    }

    public function testConnection(string $apiKey, string $model): array
    {
        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->timeout(20)
                ->post(self::BASE_URL . '/responses', [
                    'model' => $model,
                    'input' => 'Responde únicamente con OK.',
                    'max_output_tokens' => 16,
                ]);

            if ($response->successful()) {
                return [
                    'ok' => true,
                    'status' => 200,
                    'provider' => 'codex',
                    'model' => $model,
                    'message' => "Conexión exitosa con el modelo {$model}.",
                ];
            }

            $status = $response->status();
            $errorMsg = $response->json('error.message') ?? 'Error al comunicarse con OpenAI / Codex.';

            $message = match (true) {
                in_array($status, [401, 403], true) => "La clave de API fue rechazada por OpenAI (HTTP {$status}): {$errorMsg}",
                $status === 404 => "El modelo '{$model}' no está disponible (HTTP 404): {$errorMsg}",
                $status === 429 => "Se alcanzó el límite de cuota o peticiones de OpenAI (HTTP 429): {$errorMsg}",
                default => "Error de OpenAI / Codex (HTTP {$status}): {$errorMsg}",
            };

            return [
                'ok' => false,
                'status' => $status,
                'provider' => 'codex',
                'model' => $model,
                'message' => $message,
            ];
        } catch (Exception $e) {
            return [
                'ok' => false,
                'status' => 500,
                'provider' => 'codex',
                'model' => $model,
                'message' => 'No se pudo conectar con la API de OpenAI / Codex: ' . $e->getMessage(),
            ];
        }
    }

    public function listModels(string $apiKey): array
    {
        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->timeout(15)
                ->get(self::BASE_URL . '/models');

            if (!$response->successful()) {
                $status = $response->status();
                $errorMsg = $response->json('error.message') ?? 'No se pudieron consultar los modelos de OpenAI.';
                $message = match (true) {
                    in_array($status, [401, 403], true) => "La clave de API fue rechazada por OpenAI (HTTP {$status}): {$errorMsg}",
                    $status === 429 => "Se alcanzó el límite de peticiones de OpenAI (HTTP 429): {$errorMsg}",
                    default => "Error de OpenAI al listar modelos (HTTP {$status}): {$errorMsg}",
                };

                return [
                    'ok' => false,
                    'status' => $status,
                    'provider' => 'codex',
                    'models' => [],
                    'count' => 0,
                    'message' => $message,
                ];
            }

            $items = $response->json('data', []);
            $filtered = [];

            foreach ($items as $item) {
                $id = (string) ($item['id'] ?? '');
                if ($id === '') {
                    continue;
                }

                if (!preg_match('/^(gpt-|o1|o3|o4|chatgpt-|codex)/i', $id)) {
                    continue;
                }

                if (preg_match('/(embedding|whisper|tts|dall-e|moderation|realtime|audio|transcribe|image|search|diarize|sora)/i', $id)) {
                    continue;
                }

                $filtered[$id] = [
                    'id' => $id,
                    'name' => $id,
                    'description' => null,
                    'created' => (int) ($item['created'] ?? 0),
                ];
            }

            $modelList = array_values($filtered);
            usort($modelList, function (array $a, array $b): int {
                if ($a['created'] !== $b['created']) {
                    return $b['created'] <=> $a['created'];
                }

                return strcmp($a['id'], $b['id']);
            });

            $cleanList = array_map(fn (array $item) => [
                'id' => $item['id'],
                'name' => $item['name'],
                'description' => $item['description'],
            ], $modelList);

            return [
                'ok' => true,
                'status' => 200,
                'provider' => 'codex',
                'models' => $cleanList,
                'count' => count($cleanList),
                'message' => 'Modelos de OpenAI / Codex consultados correctamente.',
            ];
        } catch (Exception $e) {
            return [
                'ok' => false,
                'status' => 500,
                'provider' => 'codex',
                'models' => [],
                'count' => 0,
                'message' => 'No se pudo consultar la lista de modelos de OpenAI / Codex: ' . $e->getMessage(),
            ];
        }
    }

    private function supportsTemperature(string $model): bool
    {
        return !preg_match('/^(o1|o3|o4|gpt-5|codex)/i', $model);
    }

    private function extractResponsesText(array $json): string
    {
        if (isset($json['output_text']) && is_string($json['output_text']) && trim($json['output_text']) !== '') {
            return $json['output_text'];
        }

        $chunks = [];
        foreach ($json['output'] ?? [] as $item) {
            if (($item['type'] ?? '') !== 'message') {
                continue;
            }
            foreach ($item['content'] ?? [] as $block) {
                if (isset($block['text']) && is_string($block['text'])) {
                    $chunks[] = $block['text'];
                }
            }
        }

        return implode("\n", $chunks);
    }
}
