import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Copy, Check, FileDown, Briefcase, Award, Sparkles, Loader2, 
  BookOpen, Eye, Users, FileText, Layers, Sliders, Mail, Send,
  RefreshCw, Paperclip, ExternalLink, ArrowDownUp, GraduationCap, Camera
} from 'lucide-react';
import { downloadTailoredResumePdf, generateCoverEmail, getResumePhotoUrl } from '../services/api';
import { sortExperiencesDescending, sortEducationDescending } from '../utils/dateSorter';

export default function TailoredCvPreview({ tailoredResume, activeResume }) {
  const [copied, setCopied] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [tab, setTab] = useState('harvard'); // 'harvard' | 'modern' | 'markdown' | 'email'
  const [downloadError, setDownloadError] = useState(null);

  // Control de paginación y fuente A4
  const [pageMode, setPageMode] = useState('multi'); // 'multi' (varias hojas) | 'single' (forzar en 1 hoja)
  const [fontSize, setFontSize] = useState('12pt'); // '12pt' | '11pt' | '10pt' | '9.5pt'
  const [isOverflowingOnePage, setIsOverflowingOnePage] = useState(false);

  // Control de foto carnet & modo ATS
  const [includePhoto, setIncludePhoto] = useState(false);
  const [photoShape, setPhotoShape] = useState('carnet'); // 'carnet' | 'circle'
  const [photoPosition, setPhotoPosition] = useState('right'); // 'left' | 'right'

  const a4SheetRef = useRef(null);

  if (!tailoredResume) return null;

  const hasResumePhoto = Boolean(activeResume?.id && activeResume?.has_photo);
  const photoPreviewUrl = hasResumePhoto ? getResumePhotoUrl(activeResume, photoShape) : null;
  const showPhotoInCv = includePhoto && Boolean(photoPreviewUrl);

  const { id: tailoredResumeId, content, summary_optimized } = tailoredResume;
  const skills = content?.skills || [];
  
  // Ordenar cronológicamente descendente (más reciente de primero)
  const experiences = useMemo(() => {
    return sortExperiencesDescending(content?.highlighted_experiences || []);
  }, [content?.highlighted_experiences]);

  const personalInfo = activeResume?.content?.personal_info || {};
  const education = useMemo(() => {
    return sortEducationDescending(activeResume?.content?.education || []);
  }, [activeResume?.content?.education]);

  const references = tailoredResume?.content?.references || activeResume?.content?.references || [];
  const candidateName = personalInfo.name || 'Candidato';

  // Estados del Correo de Postulación
  const initialCoverEmail = content?.cover_email || {};
  const [emailSubject, setEmailSubject] = useState(
    initialCoverEmail.subject || 
    `Postulación: ${experiences[0]?.role || personalInfo.title || 'Posición Vacante'} - ${candidateName}`
  );
  const [recipientHint, setRecipientHint] = useState(
    initialCoverEmail.recipient_hint || 'Equipo de Selección / Recursos Humanos'
  );
  const [emailBody, setEmailBody] = useState(
    initialCoverEmail.body || 
    `Estimado equipo de selección,\n\nLe escribo con gran entusiasmo para presentar mi postulación a la posición vacante. Al revisar detalladamente los requisitos, encontré una sólida alineación con mi perfil y trayectoria profesional.\n\nCuento con experiencia comprobada en ${skills.slice(0, 4).join(', ')}, habiendo liderado iniciativas y generado logros concretos en mis roles más recientes. Me apasiona la posibilidad de aportar estas competencias y mi capacidad de resolución de problemas a su organización.\n\nAdjunto a este mensaje mi Currículum Vitae en formato Harvard A4 con el desglose detallado de mi experiencia y formación. Quedo a su total disposición para coordinar una entrevista y profundizar en cómo puedo contribuir a sus objetivos.\n\nAgradeciendo de antemano su atención,\n\nAtentamente,\n${candidateName}\n${[personalInfo.phone, personalInfo.email, personalInfo.linkedin].filter(Boolean).join(' | ')}`
  );
  const [emailTone, setEmailTone] = useState('professional'); // 'professional' | 'direct' | 'achievement'
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [emailError, setEmailError] = useState(null);
  const [copyEmailStatus, setCopyEmailStatus] = useState(null); // 'subject' | 'body' | 'all' | null

  // Sincronizar si cambia el tailoredResume
  useEffect(() => {
    if (content?.cover_email) {
      if (content.cover_email.subject) setEmailSubject(content.cover_email.subject);
      if (content.cover_email.body) setEmailBody(content.cover_email.body);
      if (content.cover_email.recipient_hint) setRecipientHint(content.cover_email.recipient_hint);
    }
  }, [tailoredResumeId, content?.cover_email]);

  // Detectar si el contenido sobrepasa la primera hoja A4 (~1123px en 96DPI)
  useEffect(() => {
    if (a4SheetRef.current) {
      const height = a4SheetRef.current.scrollHeight;
      const onePageHeight = 1120;
      setIsOverflowingOnePage(height > onePageHeight);
    }
  }, [tab, pageMode, fontSize, experiences, education, skills, references]);

  // Toggle de 1 hoja vs varias hojas
  const handleToggleSinglePage = (mode) => {
    setPageMode(mode);
    if (mode === 'single') {
      setFontSize('9.5pt');
    } else {
      setFontSize('12pt');
    }
  };

  const generateMarkdown = () => {
    let md = `# ${candidateName.toUpperCase()}\n`;
    if (personalInfo.title) md += `${personalInfo.title}\n`;
    const contactLine = [
      personalInfo.location,
      personalInfo.phone,
      personalInfo.email,
      personalInfo.linkedin,
    ].filter(Boolean).join(' | ');
    if (contactLine) md += `${contactLine}\n\n`;

    md += `## RESUMEN PROFESIONAL\n${summary_optimized || ''}\n\n`;

    if (experiences.length > 0) {
      md += `## EXPERIENCIA LABORAL\n`;
      experiences.forEach((exp) => {
        md += `\n### ${exp.company || ''} - ${exp.role || ''} (${exp.period || ''})\n`;
        const achievements = exp.achievements || exp.highlights || [];
        achievements.forEach((ach) => {
          md += `- ${ach}\n`;
        });
      });
      md += '\n';
    }

    if (education.length > 0) {
      md += `## EDUCACIÓN\n`;
      education.forEach((edu) => {
        md += `- **${edu.institution || ''}** — ${edu.degree || ''} (${edu.period || ''})\n`;
      });
      md += '\n';
    }

    if (skills.length > 0) {
      md += `## HABILIDADES CLAVE\n${skills.join(', ')}\n\n`;
    }

    if (references.length > 0) {
      md += `## REFERENCIAS PERSONALES\n`;
      references.forEach((ref) => {
        md += `- **${ref.name || ''}** — ${ref.role || ''} (${ref.phone || ref.email || ''})\n`;
      });
    }

    return md;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generateMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    setDownloadError(null);
    try {
      const filename = `${candidateName.toLowerCase().replace(/\s+/g, '-')}-cv-harvard-a4.pdf`;
      await downloadTailoredResumePdf(tailoredResumeId, filename, {
        singlePage: pageMode === 'single',
        fontSize,
        includePhoto: includePhoto && hasResumePhoto,
        photoShape,
        photoPosition,
      });
    } catch (err) {
      console.error(err);
      setDownloadError(err.message || 'Error al descargar el PDF.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // Manejadores del Correo de Postulación
  const handleRegenerateEmail = async (selectedTone = emailTone) => {
    setIsGeneratingEmail(true);
    setEmailError(null);
    try {
      const result = await generateCoverEmail(tailoredResumeId, selectedTone);
      if (result) {
        if (result.subject) setEmailSubject(result.subject);
        if (result.body) setEmailBody(result.body);
        if (result.recipient_hint) setRecipientHint(result.recipient_hint);
      }
    } catch (err) {
      console.error(err);
      setEmailError(err.message || 'Error al regenerar el correo.');
    } finally {
      setIsGeneratingEmail(false);
    }
  };

  const handleCopyEmailSubject = () => {
    navigator.clipboard.writeText(emailSubject);
    setCopyEmailStatus('subject');
    setTimeout(() => setCopyEmailStatus(null), 2500);
  };

  const handleCopyEmailBody = () => {
    navigator.clipboard.writeText(emailBody);
    setCopyEmailStatus('body');
    setTimeout(() => setCopyEmailStatus(null), 2500);
  };

  const handleCopyFullEmail = () => {
    const fullText = `Asunto: ${emailSubject}\n\n${emailBody}`;
    navigator.clipboard.writeText(fullText);
    setCopyEmailStatus('all');
    setTimeout(() => setCopyEmailStatus(null), 2500);
  };

  const handleOpenMailClient = () => {
    const mailto = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.location.href = mailto;
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none space-y-6">
      {/* Header Superior */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Versión Optimizada del CV
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Formato Harvard A4
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Maquetación académica en hoja A4, tipografía Arial 12 y experiencias en orden descendente.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector de Pestañas */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setTab('harvard')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                tab === 'harvard'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Hoja A4 (Harvard)</span>
            </button>
            <button
              onClick={() => setTab('modern')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                tab === 'modern'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Tarjetas</span>
            </button>
            <button
              onClick={() => setTab('markdown')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                tab === 'markdown'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              Markdown
            </button>
            <button
              onClick={() => setTab('email')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                tab === 'email'
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-sm'
                  : 'text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Texto para Correo</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </button>
          </div>

          {/* Botón Copiar */}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span>¡Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                <span>Copiar CV</span>
              </>
            )}
          </button>

          {/* Botón Principal: DESCARGAR PDF HARVARD A4 */}
          <button
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-500/20 active:scale-95 transition disabled:opacity-50 cursor-pointer"
          >
            {isDownloadingPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generando A4...</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                <span>Descargar PDF (Harvard A4)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {downloadError && (
        <div className="p-3 text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl">
          {downloadError}
        </div>
      )}

      {/* Banner de acceso rápido al correo si está en vista Harvard */}
      {tab !== 'email' && (
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 text-xs">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <Mail className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              <strong>¿Listo para postularte?</strong> Hemos redactado un correo de presentación persuasivo con tus fortalezas clave.
            </span>
          </div>
          <button
            onClick={() => setTab('email')}
            className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 ml-3 flex items-center gap-1 cursor-pointer"
          >
            Ver texto para correo &rarr;
          </button>
        </div>
      )}

      {/* Barra de Controles A4 (Solo visible en pestaña Harvard) */}
      {tab === 'harvard' && (
        <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Selector de modo: Paginado vs Ajustar en 1 hoja */}
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-500" />
                Distribución en Hoja A4:
              </span>
              <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => handleToggleSinglePage('multi')}
                  className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    pageMode === 'multi'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Permitir varias hojas (Paginado normal)
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSinglePage('single')}
                  className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    pageMode === 'single'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Ajustar a 1 sola hoja (Bajar fuente)
                </button>
              </div>
            </div>

            {/* Selector fino de tamaño de fuente Arial */}
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5" />
                Tamaño Fuente:
              </span>
              <div className="inline-flex gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                {['12pt', '11pt', '10pt', '9.5pt'].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontSize(sz)}
                    className={`px-2.5 py-0.5 rounded-lg font-mono text-[11px] font-semibold transition cursor-pointer ${
                      fontSize === sz
                        ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sz === '12pt' ? '12pt (Estándar)' : sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Controles de Foto Carnet & Modo ATS */}
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-indigo-500" />
                Foto Carnet y ATS:
              </span>

              {hasResumePhoto ? (
                <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setIncludePhoto(false)}
                    className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                      !includePhoto
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    ATS Estricto (Sin foto)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludePhoto(true)}
                    className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                      includePhoto
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Con Foto Carnet
                  </button>
                </div>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[11px]">
                  Opcional: edita el perfil activo para subir una foto carnet.
                </span>
              )}
            </div>

            {hasResumePhoto && includePhoto && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Forma:</span>
                  <div className="inline-flex p-0.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setPhotoShape('carnet')}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        photoShape === 'carnet'
                          ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Carnet 3:4
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoShape('circle')}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        photoShape === 'circle'
                          ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Circular
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Posición:</span>
                  <div className="inline-flex p-0.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setPhotoPosition('left')}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        photoPosition === 'left'
                          ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Izquierda
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoPosition('right')}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        photoPosition === 'right'
                          ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Derecha
                    </button>
                  </div>
                </div>
              </div>
            )}

            {hasResumePhoto && (
              <p className="w-full text-[11px] text-slate-500 dark:text-slate-400">
                {includePhoto
                  ? 'Modo Con Foto Carnet: conserva la estructura lineal de 1 columna legible por ATS. Recomendado para LATAM, Europa o envío directo por correo.'
                  : 'Modo ATS Estricto: sin imagen embebida. Recomendado para portales automatizados de EE. UU., Reino Unido, Canadá o multinacionales.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* VISTA 1: HOJA DE PAPEL A4 (Formato Harvard) */}
      {tab === 'harvard' && (
        <div className="bg-slate-200/80 dark:bg-slate-950 p-4 sm:p-8 rounded-3xl flex flex-col items-center overflow-x-auto">
          {/* Hoja de papel con proporciones físicas exactas A4 (210mm x 297mm) */}
          <div
            ref={a4SheetRef}
            style={{
              fontFamily: 'Arial, Helvetica, sans-serif',
              fontSize: fontSize,
              lineHeight: pageMode === 'single' ? 1.25 : 1.35,
            }}
            className={`w-[210mm] min-h-[297mm] bg-white text-black shadow-2xl rounded-sm p-[18mm] relative text-left border border-slate-300 transition-all ${
              pageMode === 'single' ? 'max-h-[297mm] overflow-hidden' : ''
            }`}
          >
            {/* ENCABEZADO HARVARD */}
            {showPhotoInCv ? (
              <div
                className={`pb-3 flex items-center justify-between gap-5 ${
                  photoPosition === 'left' ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <div className="flex-1 text-left">
                  <h1 className="font-bold tracking-tight uppercase text-black text-[20pt] leading-tight mb-1">
                    {candidateName}
                  </h1>
                  {personalInfo.title && (
                    <p className="italic text-slate-700 text-[11.5pt] mb-1.5">
                      {personalInfo.title}
                    </p>
                  )}
                  <div className="text-[10pt] text-slate-700 flex flex-wrap gap-x-2 gap-y-0.5">
                    {[
                      personalInfo.location,
                      personalInfo.phone,
                      personalInfo.email,
                      personalInfo.linkedin,
                      personalInfo.website,
                    ]
                      .filter(Boolean)
                      .map((item, idx, arr) => (
                        <span key={idx}>
                          {item}
                          {idx < arr.length - 1 && <span className="ml-2 text-slate-400">•</span>}
                        </span>
                      ))}
                  </div>
                </div>

                <img
                  src={photoPreviewUrl}
                  alt={`Foto de ${candidateName}`}
                  className={`object-cover border border-slate-300 shrink-0 ${
                    photoShape === 'circle'
                      ? pageMode === 'single'
                        ? 'w-[21mm] h-[21mm] rounded-full'
                        : 'w-[24mm] h-[24mm] rounded-full'
                      : pageMode === 'single'
                        ? 'w-[19mm] h-[25.3mm] rounded-sm'
                        : 'w-[22mm] h-[29.3mm] rounded-sm'
                  }`}
                />
              </div>
            ) : (
              <div className="text-center pb-3">
                <h1 className="font-bold tracking-tight uppercase text-black text-[20pt] leading-tight mb-1">
                  {candidateName}
                </h1>
                {personalInfo.title && (
                  <p className="italic text-slate-700 text-[11.5pt] mb-1.5">
                    {personalInfo.title}
                  </p>
                )}
                <div className="text-[10pt] text-slate-700 flex flex-wrap justify-center gap-x-2 gap-y-0.5">
                  {[
                    personalInfo.location,
                    personalInfo.phone,
                    personalInfo.email,
                    personalInfo.linkedin,
                    personalInfo.website,
                  ]
                    .filter(Boolean)
                    .map((item, idx, arr) => (
                      <span key={idx}>
                        {item}
                        {idx < arr.length - 1 && <span className="ml-2 text-slate-400">•</span>}
                      </span>
                    ))}
                </div>
              </div>
            )}

            {/* RESUMEN PROFESIONAL */}
            {summary_optimized && (
              <div className="mt-3">
                <h2 className="text-[12pt] font-bold uppercase tracking-wider text-black border-b-[1.5px] border-black pb-0.5 mb-1.5">
                  Resumen Profesional
                </h2>
                <p className="text-justify leading-relaxed text-slate-800">
                  {summary_optimized}
                </p>
              </div>
            )}

            {/* EXPERIENCIA LABORAL (Ordenada descendente) */}
            {experiences.length > 0 && (
              <div className="mt-4">
                <div className="flex items-baseline justify-between border-b-[1.5px] border-black pb-0.5 mb-2">
                  <h2 className="text-[12pt] font-bold uppercase tracking-wider text-black">
                    Experiencia Laboral
                  </h2>
                  <span className="text-[8.5pt] italic text-slate-500 font-normal">
                    (Más reciente primero)
                  </span>
                </div>
                <div className="space-y-3">
                  {experiences.map((exp, idx) => {
                    const achievements = exp.achievements || exp.highlights || [];
                    return (
                      <div key={idx} className="space-y-0.5">
                        <div className="flex justify-between items-baseline">
                          <div>
                            <span className="font-bold text-black">{exp.company || 'Empresa'}</span>
                            {exp.role && (
                              <span className="italic text-slate-800"> &mdash; {exp.role}</span>
                            )}
                          </div>
                          <span className="italic text-slate-700 text-[10pt] shrink-0 font-medium">
                            {exp.period || ''}
                          </span>
                        </div>
                        {achievements.length > 0 && (
                          <ul className="list-disc pl-5 space-y-1 text-slate-800 text-justify mt-1">
                            {achievements.map((ach, aIdx) => (
                              <li key={aIdx} className="leading-snug">{ach}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* LÍNEA INDICADORA DE CORTE DE HOJA A4 (Si sobrepasa 297mm en modo multi-hoja) */}
            {pageMode === 'multi' && isOverflowingOnePage && (
              <div className="my-6 border-b-2 border-dashed border-rose-400 relative text-center">
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-rose-50 border border-rose-300 text-rose-700 px-3 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase">
                  Fin de Hoja 1 (A4) • Comienzo de Hoja 2
                </span>
              </div>
            )}

            {/* EDUCACIÓN */}
            {education.length > 0 && (
              <div className="mt-4">
                <h2 className="text-[12pt] font-bold uppercase tracking-wider text-black border-b-[1.5px] border-black pb-0.5 mb-2">
                  Educación
                </h2>
                <div className="space-y-2">
                  {education.map((edu, idx) => (
                    <div key={idx} className="flex justify-between items-baseline">
                      <div>
                        <span className="font-bold text-black">{edu.institution || 'Universidad'}</span>
                        {edu.degree && (
                          <span className="italic text-slate-800"> &mdash; {edu.degree}</span>
                        )}
                      </div>
                      <span className="italic text-slate-700 text-[10pt] shrink-0 font-medium">
                        {edu.period || ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* HABILIDADES CLAVE */}
            {skills.length > 0 && (
              <div className="mt-4">
                <h2 className="text-[12pt] font-bold uppercase tracking-wider text-black border-b-[1.5px] border-black pb-0.5 mb-1.5">
                  Habilidades Técnicas y Competencias
                </h2>
                <p className="text-justify leading-relaxed text-slate-800">
                  <strong className="font-bold">Habilidades Priorizadas:</strong> {skills.join(', ')}.
                </p>
              </div>
            )}

            {/* REFERENCIAS PERSONALES */}
            {references.length > 0 && (
              <div className="mt-4">
                <h2 className="text-[12pt] font-bold uppercase tracking-wider text-black border-b-[1.5px] border-black pb-0.5 mb-2">
                  Referencias Personales y Laborales
                </h2>
                <div className="grid grid-cols-2 gap-3 text-slate-800">
                  {references.map((ref, idx) => (
                    <div key={idx} className="text-xs">
                      <div className="font-bold text-black">{ref.name}</div>
                      {(ref.role || ref.company) && (
                        <div className="italic text-slate-700">
                          {ref.role}{ref.role && ref.company ? ' — ' : ''}{ref.company}
                        </div>
                      )}
                      {ref.relation && (
                        <div className="text-slate-600 text-[10px]">Relación: {ref.relation}</div>
                      )}
                      <div className="text-slate-600 text-[10px]">
                        {ref.phone && <span>Tel: {ref.phone}</span>}
                        {ref.phone && ref.email && <span> • </span>}
                        {ref.email && <span>Email: {ref.email}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VISTA 2: MODO TARJETAS / MODERNO */}
      {tab === 'modern' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100/80 dark:border-indigo-900/40">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 mb-2 flex items-center gap-2">
              <Award className="w-4 h-4" /> Resumen Profesional Adaptado
            </h4>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
              {summary_optimized}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
              Habilidades Clave Priorizadas
            </h4>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, index) => (
                <span
                  key={index}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700/60 hover:border-indigo-500 transition"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {experiences.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Logros y Experiencia Enfocada en la Vacante
                </h4>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                  Orden cronológico descendente
                </span>
              </div>
              <div className="space-y-4">
                {experiences.map((exp, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div className="flex items-center gap-2 font-bold text-sm text-slate-800 dark:text-slate-200">
                        <Briefcase className="w-4 h-4 text-indigo-500" />
                        <span>{exp.role}</span>
                        {exp.company && (
                          <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                            • {exp.company}
                          </span>
                        )}
                      </div>
                      {exp.period && (
                        <span className="text-xs font-medium text-slate-400 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                          {exp.period}
                        </span>
                      )}
                    </div>

                    <ul className="space-y-2 pl-4 list-disc text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {(exp.achievements || exp.highlights || []).map((ach, aIdx) => (
                        <li key={aIdx}>{ach}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {references.length > 0 && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-500" /> Referencias Personales y Laborales
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {references.map((ref, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-1 text-xs"
                  >
                    <p className="font-bold text-slate-900 dark:text-slate-100">{ref.name}</p>
                    {(ref.role || ref.company) && (
                      <p className="text-slate-600 dark:text-slate-400">{ref.role} — {ref.company}</p>
                    )}
                    {ref.phone && <p className="text-slate-500">Tel: {ref.phone}</p>}
                    {ref.email && <p className="text-slate-500">Email: {ref.email}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VISTA 3: MARKDOWN */}
      {tab === 'markdown' && (
        <div className="relative">
          <pre className="p-4 rounded-2xl bg-slate-950 text-slate-300 text-xs font-mono overflow-x-auto leading-relaxed max-h-[500px]">
            {generateMarkdown()}
          </pre>
        </div>
      )}

      {/* VISTA 4: CORREO DE POSTULACIÓN */}
      {tab === 'email' && (
        <div className="space-y-6">
          {/* Barra superior de configuración de tono del correo */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Texto de Correo de Presentación
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Listo para copiar o enviar directamente en tu cliente de correo (Gmail, Outlook).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Selector de Tono */}
              <div className="inline-flex bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setEmailTone('professional')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    emailTone === 'professional'
                      ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Formal
                </button>
                <button
                  type="button"
                  onClick={() => setEmailTone('direct')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    emailTone === 'direct'
                      ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Directo
                </button>
                <button
                  type="button"
                  onClick={() => setEmailTone('achievement')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    emailTone === 'achievement'
                      ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Logros
                </button>
              </div>

              {/* Botón Regenerar con IA */}
              <button
                type="button"
                onClick={() => handleRegenerateEmail(emailTone)}
                disabled={isGeneratingEmail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {isGeneratingEmail ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Redactando...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerar con IA</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {emailError && (
            <div className="p-3 text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl">
              {emailError}
            </div>
          )}

          {/* Tarjeta Visual de Correo Electrónico (Mock Client) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden shadow-sm">
            {/* Cabecera del Correo */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
              {/* De */}
              <div className="flex items-center text-xs">
                <span className="w-16 font-semibold text-slate-500 dark:text-slate-400">De:</span>
                <span className="font-medium text-slate-900 dark:text-slate-200">
                  {candidateName} {personalInfo.email ? `&lt;${personalInfo.email}&gt;` : ''}
                </span>
              </div>

              {/* Para */}
              <div className="flex items-center text-xs">
                <span className="w-16 font-semibold text-slate-500 dark:text-slate-400">Para:</span>
                <input
                  type="text"
                  value={recipientHint}
                  onChange={(e) => setRecipientHint(e.target.value)}
                  placeholder="ej. Reclutador / Empresa"
                  className="flex-1 bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-indigo-500 focus:outline-none text-slate-800 dark:text-slate-200 text-xs px-1 py-0.5"
                />
              </div>

              {/* Asunto */}
              <div className="flex items-center text-xs gap-2 pt-1">
                <span className="w-16 font-semibold text-slate-500 dark:text-slate-400 shrink-0">Asunto:</span>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleCopyEmailSubject}
                  title="Copiar asunto"
                  className="shrink-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-300 transition text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  {copyEmailStatus === 'subject' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-600 font-bold">¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      <span>Copiar Asunto</span>
                    </>
                  )}
                </button>
              </div>

              {/* Badge de Archivo Adjunto */}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {candidateName.toLowerCase().replace(/\s+/g, '-')}-cv-harvard-a4.pdf
                  </span>
                  <span className="text-[10pt] text-slate-400">(Currículum Adaptado en Formato Harvard)</span>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Descargar para adjuntar
                </button>
              </div>
            </div>

            {/* Cuerpo del Mensaje */}
            <div className="p-5 space-y-4">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Cuerpo del Mensaje (Editable):
              </label>
              <textarea
                rows={12}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-sans leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-y"
              />

              {/* Botones de Acción del Correo */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyFullEmail}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 active:scale-95 shadow-md shadow-indigo-600/20 transition cursor-pointer"
                  >
                    {copyEmailStatus === 'all' ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-300" />
                        <span>¡Todo Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar Todo (Asunto + Cuerpo)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyEmailBody}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition cursor-pointer"
                  >
                    {copyEmailStatus === 'body' ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-500" />
                        <span className="text-emerald-600 font-bold">¡Cuerpo Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-slate-400" />
                        <span>Copiar Solo Cuerpo</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOpenMailClient}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Abrir en mi Correo (Gmail / Outlook)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Consejos y Buenas Prácticas */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-300 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              💡 Consejos para el envío de tu postulación:
            </p>
            <ul className="list-disc pl-5 space-y-0.5 text-amber-800 dark:text-amber-400">
              <li>Haz clic en <strong>"Descargar PDF (Harvard A4)"</strong> y adjúntalo a tu correo antes de hacer clic en enviar.</li>
              <li>Si sabes el nombre del reclutador o líder técnico, sustituye <em>"Estimado equipo de selección"</em> por su nombre directo (ej. <em>"Estimada Laura"</em>).</li>
              <li>Puedes personalizar el cuerpo del texto arriba antes de copiarlo.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
