import React from 'react';
import { CheckCircle, AlertTriangle, Lightbulb, Target } from 'lucide-react';

export default function AnalysisPanel({ analysis }) {
  if (!analysis) return null;

  const { match_score, strengths, gaps, recommendations } = analysis;

  const getScoreTheme = (score) => {
    if (score >= 80) {
      return {
        text: 'text-emerald-500 dark:text-emerald-400',
        border: 'border-emerald-500',
        bgBadge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
        label: 'Compatibilidad Alta',
      };
    }
    if (score >= 60) {
      return {
        text: 'text-amber-500 dark:text-amber-400',
        border: 'border-amber-500',
        bgBadge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
        label: 'Compatibilidad Media',
      };
    }
    return {
      text: 'text-rose-500 dark:text-rose-400',
      border: 'border-rose-500',
      bgBadge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
      label: 'Requiere Capacitación',
    };
  };

  const theme = getScoreTheme(match_score);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Tarjeta de Score Principal */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <Target className="w-3.5 h-3.5 text-indigo-500" />
            Resultado del Matching
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
            Compatibilidad con el Puesto
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl">
            La IA evaluó tus habilidades, experiencia previa y proyectos frente a los requisitos técnicos de la oferta.
          </p>
        </div>

        {/* Círculo de porcentaje */}
        <div className="flex flex-col items-center">
          <div className={`w-28 h-28 rounded-full border-8 ${theme.border} flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950/60 shadow-inner`}>
            <span className={`text-3xl font-extrabold ${theme.text}`}>
              {match_score}%
            </span>
          </div>
          <span className={`mt-2 text-xs font-semibold px-3 py-0.5 rounded-full ${theme.bgBadge}`}>
            {theme.label}
          </span>
        </div>
      </div>

      {/* Grid de Fortalezas y Brechas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Fortalezas */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-7 border border-slate-200/80 dark:border-slate-800 shadow-lg shadow-slate-200/30 dark:shadow-none flex flex-col">
          <div className="flex items-center gap-2.5 mb-4 text-emerald-600 dark:text-emerald-400 font-bold text-base">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
            </div>
            Fortalezas Destacadas
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Puntos donde tu perfil supera o encaja directamente con la vacante:
          </p>
          <ul className="space-y-3 flex-1">
            {strengths?.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 text-sm text-slate-700 dark:text-slate-300"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <span className="leading-snug">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Brechas */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-7 border border-slate-200/80 dark:border-slate-800 shadow-lg shadow-slate-200/30 dark:shadow-none flex flex-col">
          <div className="flex items-center gap-2.5 mb-4 text-rose-600 dark:text-rose-400 font-bold text-base">
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
            </div>
            Brechas / Habilidades Faltantes
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Requisitos o palabras clave no encontradas en tu CV base:
          </p>
          <ul className="space-y-3 flex-1">
            {gaps?.map((gap, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 text-sm text-slate-700 dark:text-slate-300"
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                <span className="leading-snug">{gap}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recomendaciones */}
      {recommendations && recommendations.length > 0 && (
        <div className="bg-gradient-to-r from-indigo-50/80 via-white to-purple-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 rounded-3xl p-6 border border-indigo-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2.5 mb-3 text-indigo-700 dark:text-indigo-400 font-bold text-sm">
            <Lightbulb className="w-5 h-5 text-indigo-500" />
            Recomendaciones para la Postulación y Entrevista
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-white/80 dark:bg-slate-800/50 border border-indigo-100/50 dark:border-slate-700/50 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
              >
                {rec}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
