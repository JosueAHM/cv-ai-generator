<?php

namespace App\Services;

use App\Models\AppSetting;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Schema;
use Throwable;

class AiSettingsService
{
    public const KEY_ACTIVE_PROVIDER = 'ai_provider';
    public const KEY_GEMINI_API_KEY = 'gemini_api_key';
    public const KEY_GEMINI_MODEL = 'gemini_model';
    public const DEFAULT_MODEL = 'gemini-2.5-flash';

    public const PROVIDER_GEMINI = 'gemini';
    public const PROVIDER_CODEX = 'codex';
    public const PROVIDER_CLAUDE = 'claude';
    public const DEFAULT_PROVIDER = self::PROVIDER_GEMINI;

    public const PROVIDERS = [
        self::PROVIDER_GEMINI => [
            'label' => 'Google Gemini',
            'api_key_setting' => self::KEY_GEMINI_API_KEY,
            'model_setting' => self::KEY_GEMINI_MODEL,
            'config_key' => 'gemini',
            'default_model' => self::DEFAULT_MODEL,
        ],
        self::PROVIDER_CODEX => [
            'label' => 'OpenAI / Codex',
            'api_key_setting' => 'codex_api_key',
            'model_setting' => 'codex_model',
            'config_key' => 'codex',
            'default_model' => 'gpt-4.1-mini',
        ],
        self::PROVIDER_CLAUDE => [
            'label' => 'Anthropic Claude',
            'api_key_setting' => 'claude_api_key',
            'model_setting' => 'claude_model',
            'config_key' => 'claude',
            'default_model' => 'claude-sonnet-4-5',
        ],
    ];

    private const PLACEHOLDERS = [
        'your_gemini_api_key_here',
        'tu_clave_de_gemini_aqui',
        'tu_clave_de_api_aqui',
        'your_openai_api_key_here',
        'your_anthropic_api_key_here',
        'sk-your-key-here',
        'sk-ant-your-key-here',
    ];

    /**
     * Lista los identificadores de proveedores de IA soportados.
     */
    public function getSupportedProviders(): array
    {
        return array_keys(self::PROVIDERS);
    }

    /**
     * Verifica si el identificador de proveedor es válido.
     */
    public function isValidProvider(?string $provider): bool
    {
        if (!is_string($provider)) {
            return false;
        }

        return array_key_exists(strtolower(trim($provider)), self::PROVIDERS);
    }

    /**
     * Normaliza un proveedor o retorna el proveedor activo por defecto.
     */
    public function normalizeProvider(?string $provider): string
    {
        if ($this->isValidProvider($provider)) {
            return strtolower(trim((string) $provider));
        }

        return $this->getActiveProvider();
    }

    /**
     * Retorna el nombre legible de un proveedor de IA.
     */
    public function getProviderLabel(string $provider): string
    {
        $resolved = $this->isValidProvider($provider) ? strtolower(trim($provider)) : self::DEFAULT_PROVIDER;

        return self::PROVIDERS[$resolved]['label'];
    }

    /**
     * Determina el proveedor activo dando prioridad a base de datos, luego .env y luego el primero configurado.
     */
    public function getActiveProvider(): string
    {
        $dbProvider = $this->getDatabaseActiveProvider();
        if ($dbProvider !== null) {
            return $dbProvider;
        }

        $envProvider = config('services.ai.provider');
        if ($this->isValidProvider($envProvider)) {
            return strtolower(trim((string) $envProvider));
        }

        foreach ($this->getSupportedProviders() as $candidate) {
            if ($this->getEffectiveApiKey($candidate) !== null) {
                return $candidate;
            }
        }

        return self::DEFAULT_PROVIDER;
    }

    /**
     * Determina si una API Key es válida y no corresponde a un placeholder vacío.
     */
    public function isValidKey(?string $key): bool
    {
        if ($key === null) {
            return false;
        }

        $trimmed = trim($key);
        if ($trimmed === '') {
            return false;
        }

        return !in_array(strtolower($trimmed), self::PLACEHOLDERS, true);
    }

    /**
     * Obtiene la clave de API guardada y cifrada en base de datos para un proveedor.
     */
    public function getDatabaseApiKey(?string $provider = null): ?string
    {
        if (!$this->settingsTableExists()) {
            return null;
        }

        $meta = $this->providerMeta($provider);
        $setting = AppSetting::where('key', $meta['api_key_setting'])->first();
        if (!$setting || $setting->value === null || trim($setting->value) === '') {
            return null;
        }

        $rawValue = $setting->value;
        if ($setting->is_encrypted) {
            try {
                $rawValue = Crypt::decryptString($rawValue);
            } catch (DecryptException) {
                return null;
            }
        }

        $trimmed = trim($rawValue);

        return $this->isValidKey($trimmed) ? $trimmed : null;
    }

    /**
     * Obtiene la clave de API configurada mediante archivo .env / config para un proveedor.
     */
    public function getEnvApiKey(?string $provider = null): ?string
    {
        $meta = $this->providerMeta($provider);
        $envKey = config("services.{$meta['config_key']}.api_key");
        if (!is_string($envKey)) {
            return null;
        }

        $trimmed = trim($envKey);

        return $this->isValidKey($trimmed) ? $trimmed : null;
    }

    /**
     * Obtiene el modelo guardado en base de datos para un proveedor, si existe.
     */
    public function getDatabaseModel(?string $provider = null): ?string
    {
        if (!$this->settingsTableExists()) {
            return null;
        }

        $meta = $this->providerMeta($provider);
        $setting = AppSetting::where('key', $meta['model_setting'])->first();
        if (!$setting || $setting->value === null) {
            return null;
        }

        $trimmed = trim($setting->value);

        return $trimmed !== '' ? $trimmed : null;
    }

    /**
     * Obtiene el modelo configurado por entorno o el valor por defecto para un proveedor.
     */
    public function getEnvModel(?string $provider = null): string
    {
        $meta = $this->providerMeta($provider);
        $envModel = config("services.{$meta['config_key']}.model");
        if (is_string($envModel) && trim($envModel) !== '') {
            return trim($envModel);
        }

        return $meta['default_model'];
    }

    /**
     * Retorna la clave activa del proveedor dando prioridad a la base de datos sobre el entorno.
     */
    public function getEffectiveApiKey(?string $provider = null): ?string
    {
        $resolved = $this->resolveProviderArgument($provider);

        return $this->getDatabaseApiKey($resolved) ?? $this->getEnvApiKey($resolved);
    }

    /**
     * Retorna el modelo activo del proveedor dando prioridad a la base de datos sobre el entorno.
     */
    public function getEffectiveModel(?string $provider = null): string
    {
        $resolved = $this->resolveProviderArgument($provider);

        return $this->getDatabaseModel($resolved) ?? $this->getEnvModel($resolved);
    }

    /**
     * Enmascara una clave de API para mostrarla de forma segura en la interfaz.
     */
    public function maskKey(?string $key): ?string
    {
        if ($key === null || trim($key) === '') {
            return null;
        }

        $trimmed = trim($key);
        if (strlen($trimmed) >= 10) {
            return substr($trimmed, 0, 4) . '••••••••' . substr($trimmed, -4);
        }

        return '••••••••';
    }

    /**
     * Retorna el estado de configuración para un proveedor específico.
     */
    public function getProviderStatus(string $provider): array
    {
        $resolved = $this->normalizeProvider($provider);
        $meta = self::PROVIDERS[$resolved];

        $dbKey = $this->getDatabaseApiKey($resolved);
        $envKey = $this->getEnvApiKey($resolved);
        $hasDbKey = $dbKey !== null;
        $hasEnvKey = $envKey !== null;
        $effectiveKey = $dbKey ?? $envKey;
        $dbModel = $this->getDatabaseModel($resolved);

        return [
            'id' => $resolved,
            'label' => $meta['label'],
            'configured' => $hasDbKey || $hasEnvKey,
            'source' => $hasDbKey ? 'database' : ($hasEnvKey ? 'env' : 'none'),
            'has_database_key' => $hasDbKey,
            'has_env_key' => $hasEnvKey,
            'masked_key' => $this->maskKey($effectiveKey),
            'model' => $this->getEffectiveModel($resolved),
            'model_source' => $dbModel !== null ? 'database' : 'env',
            'default_model' => $meta['default_model'],
        ];
    }

    /**
     * Retorna el estado actual de configuración de credenciales de IA (proveedor activo y detalle por proveedor).
     */
    public function getStatus(): array
    {
        $activeProvider = $this->getActiveProvider();
        $activeStatus = $this->getProviderStatus($activeProvider);

        $providers = [];
        foreach ($this->getSupportedProviders() as $provider) {
            $providers[$provider] = $this->getProviderStatus($provider);
        }

        return [
            'provider' => $activeProvider,
            'provider_label' => $activeStatus['label'],
            'configured' => $activeStatus['configured'],
            'source' => $activeStatus['source'],
            'has_database_key' => $activeStatus['has_database_key'],
            'has_env_key' => $activeStatus['has_env_key'],
            'masked_key' => $activeStatus['masked_key'],
            'model' => $activeStatus['model'],
            'model_source' => $activeStatus['model_source'],
            'providers' => $providers,
        ];
    }

    /**
     * Guarda o actualiza la clave de API (cifrada) y el modelo para el proveedor indicado.
     */
    public function saveProviderSettings(string $provider, ?string $apiKey, ?string $model, bool $setActive = true): array
    {
        $resolved = $this->normalizeProvider($provider);
        $meta = self::PROVIDERS[$resolved];

        if ($apiKey !== null && trim($apiKey) !== '') {
            AppSetting::updateOrCreate(
                ['key' => $meta['api_key_setting']],
                [
                    'value' => Crypt::encryptString(trim($apiKey)),
                    'is_encrypted' => true,
                ]
            );
        }

        if ($model !== null && trim($model) !== '') {
            AppSetting::updateOrCreate(
                ['key' => $meta['model_setting']],
                [
                    'value' => trim($model),
                    'is_encrypted' => false,
                ]
            );
        }

        if ($setActive) {
            AppSetting::updateOrCreate(
                ['key' => self::KEY_ACTIVE_PROVIDER],
                [
                    'value' => $resolved,
                    'is_encrypted' => false,
                ]
            );
        }

        return $this->getStatus();
    }

    /**
     * Alias retrocompatible para guardar credenciales de Gemini.
     */
    public function saveGeminiSettings(?string $apiKey, ?string $model): array
    {
        return $this->saveProviderSettings(self::PROVIDER_GEMINI, $apiKey, $model);
    }

    /**
     * Elimina las credenciales y preferencias almacenadas en base de datos para un proveedor.
     */
    public function deleteProviderSettings(?string $provider = null): array
    {
        $resolved = $this->resolveProviderArgument($provider);
        $meta = self::PROVIDERS[$resolved];

        if ($this->settingsTableExists()) {
            AppSetting::whereIn('key', [
                $meta['api_key_setting'],
                $meta['model_setting'],
            ])->delete();

            $activeSetting = AppSetting::where('key', self::KEY_ACTIVE_PROVIDER)->first();
            if ($activeSetting && strtolower(trim((string) $activeSetting->value)) === $resolved) {
                $replacement = null;
                foreach ($this->getSupportedProviders() as $candidate) {
                    if ($candidate !== $resolved && $this->getDatabaseApiKey($candidate) !== null) {
                        $replacement = $candidate;
                        break;
                    }
                }

                if ($replacement !== null) {
                    $activeSetting->update(['value' => $replacement]);
                } else {
                    $activeSetting->delete();
                }
            }
        }

        return $this->getStatus();
    }

    /**
     * Alias retrocompatible para eliminar credenciales de Gemini.
     */
    public function deleteGeminiSettings(): array
    {
        return $this->deleteProviderSettings(self::PROVIDER_GEMINI);
    }

    private function getDatabaseActiveProvider(): ?string
    {
        if (!$this->settingsTableExists()) {
            return null;
        }

        $setting = AppSetting::where('key', self::KEY_ACTIVE_PROVIDER)->first();
        if (!$setting || !$this->isValidProvider($setting->value)) {
            return null;
        }

        return strtolower(trim((string) $setting->value));
    }

    private function resolveProviderArgument(?string $provider): string
    {
        if ($this->isValidProvider($provider)) {
            return strtolower(trim((string) $provider));
        }

        return $this->getActiveProvider();
    }

    private function providerMeta(?string $provider): array
    {
        return self::PROVIDERS[$this->resolveProviderArgument($provider)];
    }

    private function settingsTableExists(): bool
    {
        try {
            return Schema::hasTable('app_settings');
        } catch (Throwable) {
            return false;
        }
    }
}
