import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteAiSettings,
  fetchAiModels,
  saveAiSettings,
  testAiSettings,
} from '../services/api';

const PROVIDERS = [
  {
    id: 'gemini',
    shortLabel: 'Gemini',
    label: 'Google Gemini',
    keyLabel: 'Google Gemini API Key',
    placeholder: 'AIzaSy...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    docsLabel: 'Obtener clave en Google AI Studio',
    defaultModel: 'gemini-2.5-flash',
    fallbackPresets: [
      { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash (Recomendado)' },
      { value: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite (Más rápido)' },
      { value: 'gemini-2.5-pro', label: 'gemini-2.5-pro (Mayor precisión)' },
      { value: 'gemini-flash-latest', label: 'gemini-flash-latest' },
      { value: 'gemini-flash-lite-latest', label: 'gemini-flash-lite-latest' },
    ],
  },
  {
    id: 'codex',
    shortLabel: 'Codex',
    label: 'OpenAI / Codex',
    keyLabel: 'OpenAI / Codex API Key',
    placeholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    docsLabel: 'Obtener clave en OpenAI Platform',
    defaultModel: 'gpt-4.1-mini',
    fallbackPresets: [
      { value: 'gpt-4.1-mini', label: 'gpt-4.1-mini (Recomendado)' },
      { value: 'gpt-4.1', label: 'gpt-4.1 (Mayor precisión)' },
      { value: 'gpt-5-codex', label: 'gpt-5-codex' },
      { value: 'codex-mini-latest', label: 'codex-mini-latest' },
      { value: 'o4-mini', label: 'o4-mini' },
    ],
  },
  {
    id: 'claude',
    shortLabel: 'Claude',
    label: 'Anthropic Claude',
    keyLabel: 'Anthropic Claude API Key',
    placeholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    docsLabel: 'Obtener clave en Anthropic Console',
    defaultModel: 'claude-sonnet-4-5',
    fallbackPresets: [
      { value: 'claude-sonnet-4-5', label: 'claude-sonnet-4-5 (Recomendado)' },
      { value: 'claude-opus-4-5', label: 'claude-opus-4-5 (Mayor precisión)' },
      { value: 'claude-haiku-4-5', label: 'claude-haiku-4-5 (Más rápido)' },
      { value: 'claude-3-7-sonnet-latest', label: 'claude-3-7-sonnet-latest' },
      { value: 'claude-3-5-haiku-latest', label: 'claude-3-5-haiku-latest' },
    ],
  },
];

const PROVIDERS_BY_ID = Object.fromEntries(PROVIDERS.map((item) => [item.id, item]));
const CUSTOM_MODEL_OPTION = '__custom__';

function getProviderInitialModel(aiSettings, providerId) {
  const providerStatus = aiSettings?.providers?.[providerId];
  if (providerStatus?.model) {
    return providerStatus.model;
  }
  if (aiSettings?.provider === providerId && aiSettings?.model) {
    return aiSettings.model;
  }
  return PROVIDERS_BY_ID[providerId]?.defaultModel || 'gemini-2.5-flash';
}

export default function SettingsModal({
  isOpen = true,
  onClose,
  aiSettings,
  isFirstRun = false,
  onSettingsUpdated,
}) {
  const initialProvider =
    aiSettings?.provider && PROVIDERS_BY_ID[aiSettings.provider]
      ? aiSettings.provider
      : 'gemini';
  const initialModel = getProviderInitialModel(aiSettings, initialProvider);
  const initialPresets = PROVIDERS_BY_ID[initialProvider].fallbackPresets;
  const initialMatchesPreset = initialPresets.some((item) => item.value === initialModel);

  const [selectedProvider, setSelectedProvider] = useState(initialProvider);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [selectedModelOption, setSelectedModelOption] = useState(
    initialMatchesPreset ? initialModel : CUSTOM_MODEL_OPTION
  );
  const [customModel, setCustomModel] = useState(initialMatchesPreset ? '' : initialModel);
  const [modelsByProvider, setModelsByProvider] = useState({});
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const isBusy = isSaving || isTesting || isDeleting;
  const providerMeta = PROVIDERS_BY_ID[selectedProvider] || PROVIDERS[0];
  const currentProviderStatus = aiSettings?.providers?.[selectedProvider] || (
    aiSettings?.provider === selectedProvider ? aiSettings : null
  );
  const isSelectedProviderActive = aiSettings?.provider === selectedProvider && aiSettings?.configured;
  const cachedModels = modelsByProvider[selectedProvider] || null;
  const liveModels = cachedModels?.models || null;

  const loadModelsForProvider = useCallback(
    async (providerId, overrideKey = null, silent = false) => {
      setModelsLoading(true);
      if (!silent) {
        setModelsError(null);
      }

      try {
        const result = await fetchAiModels({
          provider: providerId,
          apiKey: overrideKey,
        });
        const fetched = Array.isArray(result?.models) ? result.models : [];

        setModelsByProvider((prev) => ({
          ...prev,
          [providerId]: {
            models: fetched,
            loaded: true,
          },
        }));
        setModelsError(null);

        if (fetched.length > 0) {
          setSelectedModelOption((prevSelected) => {
            if (prevSelected === CUSTOM_MODEL_OPTION) {
              return prevSelected;
            }
            if (fetched.some((m) => m.id === prevSelected)) {
              return prevSelected;
            }
            const preferredDefault = PROVIDERS_BY_ID[providerId]?.defaultModel;
            if (preferredDefault && fetched.some((m) => m.id === preferredDefault)) {
              return preferredDefault;
            }
            return fetched[0].id;
          });

          setCustomModel((prevCustom) => {
            const trimmed = prevCustom.trim();
            if (trimmed && fetched.some((m) => m.id === trimmed)) {
              setSelectedModelOption(trimmed);
              return '';
            }
            return prevCustom;
          });
        }

        return fetched;
      } catch (err) {
        if (!silent) {
          setModelsError(err.message);
        }
        return null;
      } finally {
        setModelsLoading(false);
      }
    },
    []
  );

  // Cargar automáticamente modelos disponibles si el proveedor ya tiene una clave configurada
  useEffect(() => {
    if (!isOpen) return undefined;
    if (!currentProviderStatus?.configured) return undefined;
    if (modelsByProvider[selectedProvider]?.loaded) return undefined;

    let cancelled = false;

    const loadInitialModels = async () => {
      await Promise.resolve();
      if (cancelled) return;

      setModelsLoading(true);
      setModelsError(null);

      try {
        const result = await fetchAiModels({ provider: selectedProvider });
        if (cancelled) return;

        const fetched = Array.isArray(result?.models) ? result.models : [];
        setModelsByProvider((prev) => ({
          ...prev,
          [selectedProvider]: {
            models: fetched,
            loaded: true,
          },
        }));

        if (fetched.length > 0) {
          setSelectedModelOption((prevSelected) => {
            if (prevSelected === CUSTOM_MODEL_OPTION) return prevSelected;
            if (fetched.some((m) => m.id === prevSelected)) return prevSelected;
            const preferredDefault = PROVIDERS_BY_ID[selectedProvider]?.defaultModel;
            if (preferredDefault && fetched.some((m) => m.id === preferredDefault)) {
              return preferredDefault;
            }
            return fetched[0].id;
          });
          setCustomModel((prevCustom) => {
            const trimmed = prevCustom.trim();
            if (trimmed && fetched.some((m) => m.id === trimmed)) {
              setSelectedModelOption(trimmed);
              return '';
            }
            return prevCustom;
          });
        }
      } catch (err) {
        if (!cancelled) {
          setModelsError(err.message);
        }
      } finally {
        if (!cancelled) {
          setModelsLoading(false);
        }
      }
    };

    loadInitialModels();

    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedProvider, currentProviderStatus?.configured, modelsByProvider]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isBusy) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isBusy, onClose]);

  if (!isOpen) return null;

  const handleSelectProvider = (providerId) => {
    if (providerId === selectedProvider || isBusy) return;

    const nextMeta = PROVIDERS_BY_ID[providerId];
    const nextModel = getProviderInitialModel(aiSettings, providerId);
    const nextCachedModels = modelsByProvider[providerId]?.models;
    const knownModels =
      nextCachedModels && nextCachedModels.length > 0
        ? nextCachedModels.map((m) => m.id)
        : nextMeta.fallbackPresets.map((m) => m.value);

    setSelectedProvider(providerId);
    setApiKey('');
    setShowKey(false);
    setConfirmDelete(false);
    setFeedback(null);
    setModelsError(null);

    if (knownModels.includes(nextModel)) {
      setSelectedModelOption(nextModel);
      setCustomModel('');
    } else {
      setSelectedModelOption(CUSTOM_MODEL_OPTION);
      setCustomModel(nextModel);
    }
  };

  const effectiveModelInput =
    selectedModelOption === CUSTOM_MODEL_OPTION ? customModel.trim() : selectedModelOption;

  const canQueryOrTest = Boolean(apiKey.trim() || currentProviderStatus?.configured);

  const handleFetchModels = async () => {
    if (!canQueryOrTest || modelsLoading) return;
    await loadModelsForProvider(selectedProvider, apiKey.trim() || null, false);
  };

  const handleTest = async () => {
    setFeedback(null);
    setIsTesting(true);
    try {
      const response = await testAiSettings({
        provider: selectedProvider,
        apiKey: apiKey.trim() || null,
        model: effectiveModelInput || null,
      });
      setFeedback({ type: 'success', message: response.message });

      if (!modelsByProvider[selectedProvider]?.loaded || apiKey.trim()) {
        await loadModelsForProvider(selectedProvider, apiKey.trim() || null, true);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFeedback(null);

    if (!apiKey.trim() && !currentProviderStatus?.configured) {
      setFeedback({
        type: 'error',
        message: `Debes ingresar tu clave de API de ${providerMeta.label} para continuar.`,
      });
      return;
    }

    if (selectedModelOption === CUSTOM_MODEL_OPTION && !customModel.trim()) {
      setFeedback({
        type: 'error',
        message: 'Ingresa el nombre del modelo personalizado o selecciona uno de la lista.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await saveAiSettings({
        provider: selectedProvider,
        apiKey: apiKey.trim() || null,
        model: effectiveModelInput || null,
      });
      onSettingsUpdated(response.data, response.message, true);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setFeedback(null);
    setIsDeleting(true);
    try {
      const response = await deleteAiSettings(selectedProvider);
      setConfirmDelete(false);
      setApiKey('');
      setModelsByProvider((prev) => {
        const next = { ...prev };
        delete next[selectedProvider];
        return next;
      });
      onSettingsUpdated(response.data, response.message, false);
      setFeedback({ type: 'success', message: response.message });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setIsDeleting(false);
    }
  };

  const sourceLabel =
    currentProviderStatus?.source === 'database'
      ? 'Guardada en la app (cifrada en SQLite)'
      : currentProviderStatus?.source === 'env'
        ? 'Cargada desde archivo .env'
        : 'Sin configurar';

  const hasLiveModels = Array.isArray(liveModels) && liveModels.length > 0;
  const saveButtonLabel = !currentProviderStatus?.configured
    ? 'Guardar configuración'
    : isSelectedProviderActive
      ? 'Actualizar'
      : 'Activar y guardar';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="settings-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                {isFirstRun && !aiSettings?.configured
                  ? 'Configuración Inicial de IA'
                  : 'Configuración de Credenciales IA'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Elige entre Gemini, Codex (OpenAI) o Claude. Tu clave se cifra en SQLite.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Cerrar configuración"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Provider Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Proveedor de IA
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PROVIDERS.map((item) => {
                const status = aiSettings?.providers?.[item.id];
                const isSelected = selectedProvider === item.id;
                const isActive = aiSettings?.provider === item.id && aiSettings?.configured;
                const isConfigured = Boolean(status?.configured);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectProvider(item.id)}
                    disabled={isBusy}
                    className={`relative px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-200 ring-1 ring-indigo-500/40'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold">{item.shortLabel}</span>
                      {isConfigured && (
                        <span
                          title="Token configurado"
                          className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                        />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {item.id === 'codex'
                          ? 'OpenAI'
                          : item.id === 'claude'
                            ? 'Anthropic'
                            : 'Google'}
                      </span>
                      {isActive && (
                        <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          Activo
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Card */}
          {currentProviderStatus?.configured ? (
            <div
              className={`p-4 rounded-2xl border space-y-1.5 ${
                isSelectedProviderActive
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isSelectedProviderActive
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {isSelectedProviderActive
                    ? `Credencial activa (${providerMeta.shortLabel})`
                    : `Credencial guardada (${providerMeta.shortLabel} - inactiva)`}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {sourceLabel}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2 pt-1">
                <span>
                  Clave actual:{' '}
                  <code className="font-mono text-slate-800 dark:text-slate-100">
                    {currentProviderStatus.masked_key}
                  </code>
                </span>
                <span>
                  Modelo:{' '}
                  <code className="font-mono text-slate-800 dark:text-slate-100">
                    {currentProviderStatus.model}
                  </code>
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-2">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Configura tu API Key de {providerMeta.label} para usar este proveedor.
              </p>
              <a
                href={providerMeta.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {providerMeta.docsLabel}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* API Key Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="provider-api-key"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {providerMeta.keyLabel}
            </label>
            <div className="relative">
              <input
                id="provider-api-key"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                autoComplete="off"
                placeholder={
                  currentProviderStatus?.configured
                    ? 'Dejar vacío para conservar la clave actual o pegar una nueva...'
                    : providerMeta.placeholder
                }
                className="w-full pl-4 pr-11 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Ocultar clave' : 'Mostrar clave'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Model Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="provider-model"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Modelo de {providerMeta.shortLabel}
              </label>

              <button
                type="button"
                onClick={handleFetchModels}
                disabled={isBusy || modelsLoading || !canQueryOrTest}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {modelsLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RefreshCw className="w-3 h-3" />
                )}
                Consultar modelos
              </button>
            </div>

            <select
              id="provider-model"
              value={selectedModelOption}
              onChange={(e) => setSelectedModelOption(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {hasLiveModels ? (
                <optgroup label={`Modelos disponibles con tu API Key (${liveModels.length})`}>
                  {liveModels.map((item) => (
                    <option key={item.id} value={item.id} className="dark:bg-slate-900">
                      {item.name && item.name !== item.id
                        ? `${item.name} (${item.id})`
                        : item.id}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <optgroup label="Modelos sugeridos">
                  {providerMeta.fallbackPresets.map((item) => (
                    <option key={item.value} value={item.value} className="dark:bg-slate-900">
                      {item.label}
                    </option>
                  ))}
                </optgroup>
              )}
              <option value={CUSTOM_MODEL_OPTION} className="dark:bg-slate-900">
                Otro (personalizado)
              </option>
            </select>

            {hasLiveModels && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Mostrando {liveModels.length} modelos disponibles para tu API Key de {providerMeta.shortLabel}.
              </p>
            )}

            {modelsError && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                No se pudieron listar modelos desde la API: {modelsError}
              </p>
            )}

            {selectedModelOption === CUSTOM_MODEL_OPTION && (
              <input
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder={`Ej. ${providerMeta.defaultModel}`}
                className="w-full mt-2 px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}
          </div>

          {/* Inline feedback */}
          {feedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-start gap-2.5 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{feedback.message}</span>
            </div>
          )}

          {/* Note when only .env credential is present */}
          {!currentProviderStatus?.has_database_key && currentProviderStatus?.has_env_key && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Nota: Actualmente estás usando la clave de {providerMeta.shortLabel} definida en el archivo <code className="font-mono">.env</code>. Si guardas una clave aquí, tendrá prioridad sobre el <code className="font-mono">.env</code>.
            </p>
          )}

          {/* Footer actions */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {/* Delete action (only when saved in DB for this provider) */}
            <div>
              {currentProviderStatus?.has_database_key && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Eliminar
                </button>
              )}

              {currentProviderStatus?.has_database_key && confirmDelete && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isBusy}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition cursor-pointer disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    ¿Confirmar eliminación?
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isBusy}
                    className="px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={handleTest}
                disabled={isBusy || !canQueryOrTest}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PlugZap className="w-3.5 h-3.5 text-indigo-500" />
                )}
                Probar conexión
              </button>

              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/20 transition cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {saveButtonLabel}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
