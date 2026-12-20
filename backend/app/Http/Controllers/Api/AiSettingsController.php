<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AI\AiService;
use App\Services\AiSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiSettingsController extends Controller
{
    public function show(AiSettingsService $settings): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $settings->getStatus(),
        ]);
    }

    public function update(Request $request, AiSettingsService $settings): JsonResponse
    {
        $validated = $request->validate([
            'provider' => 'nullable|string|in:gemini,codex,claude',
            'api_key' => 'nullable|string|min:10|max:255',
            'model' => ['nullable', 'string', 'max:120', 'regex:/^[a-zA-Z0-9._:-]+$/'],
        ], [
            'provider.in' => 'El proveedor de IA seleccionado no es válido (usa gemini, codex o claude).',
            'api_key.min' => 'La clave de API debe tener al menos 10 caracteres.',
            'model.regex' => 'El nombre del modelo solo puede contener letras, números, puntos, dos puntos, guiones y guiones bajos.',
        ]);

        $provider = $validated['provider'] ?? $settings->getActiveProvider();
        $apiKey = $validated['api_key'] ?? null;
        $model = $validated['model'] ?? null;

        if ($apiKey !== null && trim($apiKey) !== '' && !$settings->isValidKey($apiKey)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ingresa una clave de API válida (no un valor de ejemplo).',
            ], 422);
        }

        $providerStatus = $settings->getProviderStatus($provider);
        if (($apiKey === null || trim($apiKey) === '') && !$providerStatus['configured']) {
            $label = $settings->getProviderLabel($provider);
            return response()->json([
                'status' => 'error',
                'message' => "Debes ingresar una clave de API de {$label}.",
            ], 422);
        }

        $updatedStatus = $settings->saveProviderSettings($provider, $apiKey, $model, true);

        return response()->json([
            'status' => 'success',
            'message' => 'Configuración de IA guardada correctamente.',
            'data' => $updatedStatus,
        ]);
    }

    public function destroy(Request $request, AiSettingsService $settings): JsonResponse
    {
        $validated = $request->validate([
            'provider' => 'nullable|string|in:gemini,codex,claude',
        ], [
            'provider.in' => 'El proveedor de IA seleccionado no es válido (usa gemini, codex o claude).',
        ]);

        $targetProvider = $validated['provider'] ?? $settings->getActiveProvider();
        $status = $settings->deleteProviderSettings($targetProvider);
        $targetStatus = $status['providers'][$targetProvider] ?? null;
        $hasEnvForTarget = (bool) ($targetStatus['has_env_key'] ?? false);

        $message = $hasEnvForTarget
            ? 'Credenciales guardadas en la aplicación eliminadas. Se continuará usando la clave del archivo .env.'
            : 'Credenciales de IA eliminadas correctamente.';

        return response()->json([
            'status' => 'success',
            'message' => $message,
            'data' => $status,
        ]);
    }

    public function test(Request $request, AiService $ai, AiSettingsService $settings): JsonResponse
    {
        $validated = $request->validate([
            'provider' => 'nullable|string|in:gemini,codex,claude',
            'api_key' => 'nullable|string|max:255',
            'model' => ['nullable', 'string', 'max:120', 'regex:/^[a-zA-Z0-9._:-]+$/'],
        ], [
            'provider.in' => 'El proveedor de IA seleccionado no es válido (usa gemini, codex o claude).',
            'model.regex' => 'El nombre del modelo solo puede contener letras, números, puntos, dos puntos, guiones y guiones bajos.',
        ]);

        $apiKey = $validated['api_key'] ?? null;
        if ($apiKey !== null && trim($apiKey) !== '' && !$settings->isValidKey($apiKey)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ingresa una clave de API válida (no un valor de ejemplo).',
            ], 422);
        }

        $result = $ai->testConnection(
            $validated['provider'] ?? null,
            $apiKey,
            $validated['model'] ?? null
        );

        return response()->json([
            'status' => $result['ok'] ? 'success' : 'error',
            'message' => $result['message'],
            'data' => $result,
        ], $result['ok'] ? 200 : 422);
    }

    public function models(Request $request, AiService $ai, AiSettingsService $settings): JsonResponse
    {
        $validated = $request->validate([
            'provider' => 'nullable|string|in:gemini,codex,claude',
            'api_key' => 'nullable|string|max:255',
        ], [
            'provider.in' => 'El proveedor de IA seleccionado no es válido (usa gemini, codex o claude).',
        ]);

        $apiKey = $validated['api_key'] ?? null;
        if ($apiKey !== null && trim($apiKey) !== '' && !$settings->isValidKey($apiKey)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ingresa una clave de API válida (no un valor de ejemplo).',
            ], 422);
        }

        $result = $ai->listModels($validated['provider'] ?? null, $apiKey);

        if (!$result['ok']) {
            return response()->json([
                'status' => 'error',
                'message' => $result['message'],
                'data' => $result,
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'message' => $result['message'],
            'data' => [
                'provider' => $result['provider'],
                'models' => $result['models'],
                'count' => $result['count'],
            ],
        ]);
    }
}
