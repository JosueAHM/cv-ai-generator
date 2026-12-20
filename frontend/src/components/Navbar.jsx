import React from 'react';
import { Sparkles, Moon, Sun, FileText, Settings } from 'lucide-react';

export default function Navbar({
  darkMode,
  setDarkMode,
  resumes,
  selectedResumeId,
  setSelectedResumeId,
  onAddNewProfile,
  aiSettings,
  onOpenSettings,
}) {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold bg-gradient-to-r from-slate-900 via-indigo-900 to-indigo-700 dark:from-white dark:via-slate-200 dark:to-indigo-300 bg-clip-text text-transparent">
                JobFit AI
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                Beta
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Optimizador Inteligente de CVs</p>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Base Resume Selector (si existen perfiles) */}
          {resumes && resumes.length > 0 && (
            <div className="hidden sm:flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <FileText className="w-4 h-4 text-indigo-500 ml-1" />
              <select
                value={selectedResumeId || ''}
                onChange={(e) => setSelectedResumeId(Number(e.target.value))}
                className="bg-transparent text-slate-700 dark:text-slate-200 font-medium focus:outline-none pr-2 cursor-pointer max-w-[180px] truncate"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id} className="dark:bg-slate-900">
                    {r.content?.personal_info?.name ? `${r.content.personal_info.name} (${r.title})` : r.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Settings button */}
          <button
            type="button"
            onClick={onOpenSettings}
            title={
              aiSettings?.configured
                ? `Credenciales IA activas (${aiSettings.provider_label || aiSettings.provider || 'IA'}: ${aiSettings.model})`
                : 'Configurar credenciales de IA (Gemini, Codex o Claude)'
            }
            aria-label="Abrir configuración de credenciales IA"
            className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            {aiSettings && (
              <span
                className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                  aiSettings.configured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            )}
          </button>

          {/* Dark mode button */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Alternar modo oscuro"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
