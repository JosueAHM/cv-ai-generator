<?php

namespace Tests\Feature;

use App\Models\AppSetting;
use App\Services\AiSettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.ai.provider' => null,
            'services.gemini.api_key' => null,
            'services.gemini.model' => 'gemini-2.5-flash',
            'services.codex.api_key' => null,
            'services.codex.model' => 'gpt-4.1-mini',
            'services.claude.api_key' => null,
            'services.claude.model' => 'claude-sonnet-4-5',
        ]);
    }

    public function test_unconfigured_state_returns_none_and_false(): void
    {
        $response = $this->getJson('/api/v1/settings/ai');

        $response->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'configured' => false,
                    'source' => 'none',
                    'has_database_key' => false,
                    'has_env_key' => false,
                    'masked_key' => null,
                    'model' => 'gemini-2.5-flash',
                    'model_source' => 'env',
                ],
            ]);
    }

    public function test_env_fallback_returns_configured_true_and_masks_key(): void
    {
        $envKey = 'AIzaSyEnvFallbackKey123456';
        config(['services.gemini.api_key' => $envKey]);

        $response = $this->getJson('/api/v1/settings/ai');

        $response->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'configured' => true,
                    'source' => 'env',
                    'has_database_key' => false,
                    'has_env_key' => true,
                    'masked_key' => 'AIza••••••••3456',
                ],
            ]);

        $this->assertStringNotContainsString($envKey, $response->getContent());
    }

    public function test_saving_settings_encrypts_key_in_database_and_takes_precedence_over_env(): void
    {
        config(['services.gemini.api_key' => 'AIzaSyEnvKeyShouldBeOverridden99']);
        $dbKey = 'AIzaSyDatabaseSecretKey98765';

        $response = $this->putJson('/api/v1/settings/ai', [
            'api_key' => $dbKey,
            'model' => 'gemini-2.5-pro',
        ]);

        $response->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'configured' => true,
                    'source' => 'database',
                    'has_database_key' => true,
                    'has_env_key' => true,
                    'masked_key' => 'AIza••••••••8765',
                    'model' => 'gemini-2.5-pro',
                    'model_source' => 'database',
                ],
            ]);

        $this->assertStringNotContainsString($dbKey, $response->getContent());

        $stored = AppSetting::where('key', AiSettingsService::KEY_GEMINI_API_KEY)->firstOrFail();
        $this->assertTrue($stored->is_encrypted);
        $this->assertNotSame($dbKey, $stored->value);
        $this->assertSame($dbKey, app(AiSettingsService::class)->getEffectiveApiKey());
    }

    public function test_updating_only_model_preserves_existing_database_key(): void
    {
        $dbKey = 'AIzaSyKeepMyKeyIntact12345';

        $this->putJson('/api/v1/settings/ai', [
            'api_key' => $dbKey,
            'model' => 'gemini-2.5-flash',
        ])->assertOk();

        $response = $this->putJson('/api/v1/settings/ai', [
            'model' => 'gemini-2.5-flash-lite',
        ]);

        $response->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'configured' => true,
                    'source' => 'database',
                    'masked_key' => 'AIza••••••••2345',
                    'model' => 'gemini-2.5-flash-lite',
                    'model_source' => 'database',
                ],
            ]);

        $this->assertSame($dbKey, app(AiSettingsService::class)->getEffectiveApiKey());
    }

    public function test_submitting_empty_key_when_unconfigured_or_placeholder_returns_422(): void
    {
        $this->putJson('/api/v1/settings/ai', [
            'model' => 'gemini-2.5-flash',
        ])->assertStatus(422);

        $this->putJson('/api/v1/settings/ai', [
            'api_key' => 'tu_clave_de_gemini_aqui',
            'model' => 'gemini-2.5-flash',
        ])->assertStatus(422);
    }

    public function test_deleting_settings_removes_db_records_and_falls_back_cleanly(): void
    {
        $this->putJson('/api/v1/settings/ai', [
            'api_key' => 'AIzaSyTemporaryKey123456',
            'model' => 'gemini-2.5-pro',
        ])->assertOk();

        $deleteWithoutEnv = $this->deleteJson('/api/v1/settings/ai');
        $deleteWithoutEnv->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'configured' => false,
                    'source' => 'none',
                    'has_database_key' => false,
                    'masked_key' => null,
                ],
            ]);

        $this->assertDatabaseCount('app_settings', 0);

        config(['services.gemini.api_key' => 'AIzaSyEnvBackupKey112233']);
        $this->putJson('/api/v1/settings/ai', [
            'api_key' => 'AIzaSyAnotherDbKey445566',
            'model' => 'gemini-2.5-pro',
        ])->assertOk();

        $deleteWithEnv = $this->deleteJson('/api/v1/settings/ai');
        $deleteWithEnv->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'configured' => true,
                    'source' => 'env',
                    'has_database_key' => false,
                    'has_env_key' => true,
                    'masked_key' => 'AIza••••••••2233',
                ],
            ]);
    }

    public function test_testing_connection_handles_success_and_invalid_key_responses(): void
    {
        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::sequence()
                ->push([
                    'candidates' => [
                        ['content' => ['parts' => [['text' => 'OK']]]],
                    ],
                ], 200)
                ->push([
                    'error' => ['message' => 'API key not valid. Please pass a valid API key.'],
                ], 403),
        ]);

        $successResponse = $this->postJson('/api/v1/settings/ai/test', [
            'api_key' => 'AIzaSyValidTestKey123456',
            'model' => 'gemini-2.5-flash',
        ]);

        $successResponse->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'ok' => true,
                    'model' => 'gemini-2.5-flash',
                ],
            ]);

        $failureResponse = $this->postJson('/api/v1/settings/ai/test', [
            'api_key' => 'AIzaSyInvalidTestKey1234',
            'model' => 'gemini-2.5-flash',
        ]);

        $failureResponse->assertStatus(422)
            ->assertJson([
                'status' => 'error',
                'data' => [
                    'ok' => false,
                    'status' => 403,
                ],
            ]);
    }

    public function test_saving_codex_and_claude_providers_encrypts_keys_and_switches_active_provider(): void
    {
        $geminiKey = 'AIzaSyMultiGeminiKey12345';
        $codexKey = 'sk-proj-CodexSecretKey123456';
        $claudeKey = 'sk-ant-ClaudeSecretKey987654';

        $this->putJson('/api/v1/settings/ai', [
            'provider' => 'gemini',
            'api_key' => $geminiKey,
            'model' => 'gemini-2.5-flash',
        ])->assertOk();

        $codexResponse = $this->putJson('/api/v1/settings/ai', [
            'provider' => 'codex',
            'api_key' => $codexKey,
            'model' => 'gpt-5-codex',
        ]);

        $codexResponse->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'provider' => 'codex',
                    'configured' => true,
                    'model' => 'gpt-5-codex',
                    'masked_key' => 'sk-p••••••••3456',
                ],
            ]);

        $this->assertStringNotContainsString($codexKey, $codexResponse->getContent());

        $claudeResponse = $this->putJson('/api/v1/settings/ai', [
            'provider' => 'claude',
            'api_key' => $claudeKey,
            'model' => 'claude-sonnet-4-5',
        ]);

        $claudeResponse->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'provider' => 'claude',
                    'configured' => true,
                    'model' => 'claude-sonnet-4-5',
                ],
            ]);

        // Cambiar de proveedor sin reenviar api_key conserva su clave guardada
        $switchBack = $this->putJson('/api/v1/settings/ai', [
            'provider' => 'codex',
            'model' => 'gpt-4.1-mini',
        ]);

        $switchBack->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'provider' => 'codex',
                    'configured' => true,
                    'model' => 'gpt-4.1-mini',
                    'masked_key' => 'sk-p••••••••3456',
                ],
            ]);

        $service = app(AiSettingsService::class);
        $this->assertSame($geminiKey, $service->getEffectiveApiKey('gemini'));
        $this->assertSame($codexKey, $service->getEffectiveApiKey('codex'));
        $this->assertSame($claudeKey, $service->getEffectiveApiKey('claude'));

        // Eliminar solo codex mantiene gemini y claude intactos
        $this->deleteJson('/api/v1/settings/ai?provider=codex')
            ->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'provider' => 'gemini',
                    'configured' => true,
                ],
            ]);

        $this->assertNull($service->getEffectiveApiKey('codex'));
        $this->assertSame($claudeKey, $service->getEffectiveApiKey('claude'));
    }

    public function test_testing_connection_supports_codex_and_claude(): void
    {
        Http::fake([
            'https://api.openai.com/v1/responses' => Http::response([
                'id' => 'resp_123',
                'output_text' => 'OK',
            ], 200),
            'https://api.anthropic.com/v1/messages' => Http::response([
                'id' => 'msg_123',
                'content' => [['type' => 'text', 'text' => 'OK']],
            ], 200),
        ]);

        $this->postJson('/api/v1/settings/ai/test', [
            'provider' => 'codex',
            'api_key' => 'sk-test-openai-key-1234',
            'model' => 'gpt-5-codex',
        ])->assertOk()->assertJson([
            'status' => 'success',
            'data' => [
                'ok' => true,
                'provider' => 'codex',
                'model' => 'gpt-5-codex',
            ],
        ]);

        $this->postJson('/api/v1/settings/ai/test', [
            'provider' => 'claude',
            'api_key' => 'sk-ant-test-key-1234',
            'model' => 'claude-sonnet-4-5',
        ])->assertOk()->assertJson([
            'status' => 'success',
            'data' => [
                'ok' => true,
                'provider' => 'claude',
                'model' => 'claude-sonnet-4-5',
            ],
        ]);
    }

    public function test_listing_available_models_for_gemini_codex_and_claude(): void
    {
        Http::fake([
            'https://generativelanguage.googleapis.com/v1beta/models*' => Http::response([
                'models' => [
                    [
                        'name' => 'models/gemini-2.5-flash',
                        'displayName' => 'Gemini 2.5 Flash',
                        'supportedGenerationMethods' => ['generateContent'],
                    ],
                    [
                        'name' => 'models/text-embedding-004',
                        'displayName' => 'Embedding',
                        'supportedGenerationMethods' => ['embedContent'],
                    ],
                ],
            ], 200),
            'https://api.openai.com/v1/models' => Http::response([
                'data' => [
                    ['id' => 'gpt-5-codex', 'created' => 1760000000],
                    ['id' => 'gpt-4.1-mini', 'created' => 1750000000],
                    ['id' => 'text-embedding-3-large', 'created' => 1740000000],
                ],
            ], 200),
            'https://api.anthropic.com/v1/models*' => Http::response([
                'data' => [
                    ['id' => 'claude-sonnet-4-5', 'display_name' => 'Claude Sonnet 4.5'],
                    ['id' => 'claude-haiku-4-5', 'display_name' => 'Claude Haiku 4.5'],
                ],
                'has_more' => false,
            ], 200),
        ]);

        $this->postJson('/api/v1/settings/ai/models', [
            'provider' => 'gemini',
            'api_key' => 'AIzaSyModelsTestKey1234',
        ])->assertOk()->assertJson([
            'status' => 'success',
            'data' => [
                'provider' => 'gemini',
                'count' => 1,
                'models' => [
                    ['id' => 'gemini-2.5-flash', 'name' => 'Gemini 2.5 Flash'],
                ],
            ],
        ]);

        $this->postJson('/api/v1/settings/ai/models', [
            'provider' => 'codex',
            'api_key' => 'sk-models-test-key-1234',
        ])->assertOk()->assertJson([
            'status' => 'success',
            'data' => [
                'provider' => 'codex',
                'count' => 2,
                'models' => [
                    ['id' => 'gpt-5-codex'],
                    ['id' => 'gpt-4.1-mini'],
                ],
            ],
        ]);

        $this->postJson('/api/v1/settings/ai/models', [
            'provider' => 'claude',
            'api_key' => 'sk-ant-models-key-1234',
        ])->assertOk()->assertJson([
            'status' => 'success',
            'data' => [
                'provider' => 'claude',
                'count' => 2,
                'models' => [
                    ['id' => 'claude-sonnet-4-5', 'name' => 'Claude Sonnet 4.5'],
                    ['id' => 'claude-haiku-4-5', 'name' => 'Claude Haiku 4.5'],
                ],
            ],
        ]);
    }
}
