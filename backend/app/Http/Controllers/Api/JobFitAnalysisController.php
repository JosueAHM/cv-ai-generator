<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AnalyzeJobRequest;
use App\Models\Resume;
use App\Models\JobVacancy;
use App\Models\JobAnalysis;
use App\Models\TailoredResume;
use App\Services\AI\AiService;
use App\Services\CvDateSorter;
use App\Services\FileParserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Exception;

class JobFitAnalysisController extends Controller
{
    public function __construct(
        protected AiService $aiService,
        protected FileParserService $fileParser
    ) {}

    public function analyze(AnalyzeJobRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            $resume = Resume::findOrFail($validated['resume_id']);

            $jobText = $validated['job_description'] ?? null;
            $filePath = null;

            if ($request->hasFile('file')) {
                $file = $request->file('file');
                $filePath = $file->store('vacancies', 'local');
                $jobText = $this->fileParser->extractText($file);
            }

            if (empty(trim($jobText))) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No se pudo extraer texto de la descripción o archivo proporcionado.',
                ], 422);
            }

            // Ejecutar llamada al servicio de IA
            $aiResult = $this->aiService->analyzeAndAdapt($resume->content, $jobText);

            // Persistir resultados
            $result = DB::transaction(function () use ($resume, $jobText, $filePath, $aiResult) {
                $vacancy = JobVacancy::create([
                    'raw_description' => $jobText,
                    'source_file' => $filePath,
                ]);

                $analysis = JobAnalysis::create([
                    'resume_id' => $resume->id,
                    'job_vacancy_id' => $vacancy->id,
                    'match_score' => $aiResult['match_score'],
                    'strengths' => $aiResult['strengths'] ?? [],
                    'gaps' => $aiResult['gaps'] ?? [],
                    'recommendations' => $aiResult['recommendations'] ?? [],
                ]);

                $tailoredContent = $aiResult['tailored_cv'] ?? [];
                if (isset($aiResult['cover_email'])) {
                    $tailoredContent['cover_email'] = $aiResult['cover_email'];
                }

                // Asegurar orden descendente de experiencias laborales
                if (!empty($tailoredContent['highlighted_experiences'])) {
                    $tailoredContent['highlighted_experiences'] = CvDateSorter::sortExperiencesDescending(
                        $tailoredContent['highlighted_experiences']
                    );
                }

                $tailoredResume = TailoredResume::create([
                    'job_analysis_id' => $analysis->id,
                    'content' => $tailoredContent,
                    'summary_optimized' => $tailoredContent['summary'] ?? null,
                ]);

                return [
                    'analysis' => $analysis->load('jobVacancy'),
                    'tailored_resume' => $tailoredResume,
                ];
            });

            return response()->json([
                'status' => 'success',
                'message' => 'Análisis de compatibilidad generado exitosamente',
                'data' => $result,
            ], 200);

        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    public function downloadHarvardPdf(\Illuminate\Http\Request $request, TailoredResume $tailoredResume)
    {
        $analysis = $tailoredResume->jobAnalysis;
        $resume = $analysis ? $analysis->resume : null;

        $personalInfo = $resume?->content['personal_info'] ?? [];
        $education = $resume?->content['education'] ?? [];
        $references = $tailoredResume->content['references'] ?? ($resume?->content['references'] ?? []);
        $summary = $tailoredResume->summary_optimized ?: ($resume?->content['summary'] ?? '');
        $skills = $tailoredResume->content['skills'] ?? ($resume?->content['skills'] ?? []);
        $rawExperiences = $tailoredResume->content['highlighted_experiences'] ?? ($resume?->content['experience'] ?? []);
        $experiences = CvDateSorter::sortExperiencesDescending($rawExperiences);

        $rawEducation = $resume?->content['education'] ?? [];
        $education = CvDateSorter::sortEducationDescending($rawEducation);

        $singlePage = $request->boolean('single_page', false);
        $fontSize = $request->input('font_size', $singlePage ? '10pt' : '12pt');
        $includePhoto = $request->boolean('include_photo', false);
        $photoShape = in_array($request->input('photo_shape'), ['carnet', 'circle'], true) ? $request->input('photo_shape') : 'carnet';
        $photoPosition = in_array($request->input('photo_position'), ['left', 'right'], true) ? $request->input('photo_position') : 'right';
        $photoDataUri = ($includePhoto && $resume) ? $resume->getPhotoDataUri($photoShape) : null;

        $html = view('cv.harvard', [
            'personalInfo' => $personalInfo,
            'summary' => $summary,
            'experiences' => $experiences,
            'education' => $education,
            'skills' => $skills,
            'references' => $references,
            'singlePage' => $singlePage,
            'fontSize' => $fontSize,
            'photoDataUri' => $photoDataUri,
            'photoShape' => $photoShape,
            'photoPosition' => $photoPosition,
        ])->render();

        $options = new \Dompdf\Options();
        $options->set('isHtml5ParserEnabled', true);
        $options->set('isRemoteEnabled', true);
        $options->set('defaultFont', 'Helvetica');

        $dompdf = new \Dompdf\Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('a4', 'portrait');
        $dompdf->render();

        $candidateName = $personalInfo['name'] ?? 'Curriculum';
        $fileName = \Illuminate\Support\Str::slug($candidateName . '-cv-harvard-a4') . '.pdf';

        return response($dompdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
        ]);
    }

    /**
     * Genera o regenera el texto de correo de postulación para un CV adaptado.
     */
    public function generateCoverEmail(\Illuminate\Http\Request $request, TailoredResume $tailoredResume): JsonResponse
    {
        try {
            $tone = $request->input('tone', 'professional');
            $analysis = $tailoredResume->jobAnalysis;
            $jobText = $analysis?->jobVacancy?->raw_description ?? '';
            $resume = $analysis?->resume;
            $resumeData = $resume?->content ?? [];

            if (empty($jobText) && empty($resumeData)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No se encontró la vacante o el perfil del candidato asociado a este análisis.',
                ], 404);
            }

            $emailData = $this->aiService->generateCoverEmail($resumeData, $jobText, $tone);

            // Persistir en el contenido del tailored resume
            $content = $tailoredResume->content ?? [];
            $content['cover_email'] = $emailData;
            $tailoredResume->update(['content' => $content]);

            return response()->json([
                'status' => 'success',
                'message' => 'Texto de correo generado exitosamente',
                'data' => $emailData,
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Error al generar texto de correo: ' . $e->getMessage(),
            ], 500);
        }
    }
}
