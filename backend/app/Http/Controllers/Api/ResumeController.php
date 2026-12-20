<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resume;
use App\Services\AI\AiService;
use App\Services\CvDateSorter;
use App\Services\FileParserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Exception;

class ResumeController extends Controller
{
    public function index(): JsonResponse
    {
        $resumes = Resume::latest()->get();
        return response()->json([
            'status' => 'success',
            'data' => $resumes,
        ]);
    }

    public function show(Resume $resume): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $resume->load('jobAnalyses.tailoredResume'),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'required|array',
            'raw_text' => 'nullable|string',
            'is_base' => 'boolean',
        ]);

        $resume = Resume::create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Perfil creado con éxito',
            'data' => $resume,
        ], 201);
    }

    public function update(Request $request, Resume $resume): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'content' => 'sometimes|required|array',
            'raw_text' => 'nullable|string',
            'is_base' => 'boolean',
        ]);

        $resume->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Perfil actualizado con éxito',
            'data' => $resume,
        ]);
    }

    public function destroy(Resume $resume): JsonResponse
    {
        $resume->deleteStoredPhotos();
        $resume->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Perfil eliminado con éxito',
        ]);
    }

    public function uploadPhoto(Request $request, Resume $resume): JsonResponse
    {
        $request->validate([
            'photo' => 'required|file|mimes:jpg,jpeg,png,webp|max:4096',
            'photo_square' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $resume->deleteStoredPhotos();

        $photoPath = $request->file('photo')->store('photos', 'local');
        $squarePath = $request->hasFile('photo_square')
            ? $request->file('photo_square')->store('photos', 'local')
            : null;

        $resume->update([
            'photo_path' => $photoPath,
            'photo_square_path' => $squarePath,
        ]);
        $resume->touch();

        return response()->json([
            'status' => 'success',
            'message' => 'Foto de perfil guardada con éxito',
            'data' => $resume->fresh(),
        ]);
    }

    public function showPhoto(Request $request, Resume $resume)
    {
        $shape = $request->query('shape', 'carnet');
        $path = ($shape === 'circle' && !empty($resume->photo_square_path) && Storage::disk('local')->exists($resume->photo_square_path))
            ? $resume->photo_square_path
            : $resume->photo_path;

        if (empty($path) || !Storage::disk('local')->exists($path)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Foto no encontrada.',
            ], 404);
        }

        return Storage::disk('local')->response($path, null, [
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }

    public function deletePhoto(Resume $resume): JsonResponse
    {
        $resume->deleteStoredPhotos();
        $resume->update([
            'photo_path' => null,
            'photo_square_path' => null,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Foto eliminada con éxito',
            'data' => $resume->fresh(),
        ]);
    }

    public function parseCv(Request $request, FileParserService $fileParser, AiService $ai): JsonResponse
    {
        $request->validate([
            'file' => 'nullable|file|mimes:pdf,txt,png,jpg,jpeg,webp|max:10240',
            'raw_text' => 'nullable|string',
        ]);

        try {
            $resumeText = '';

            if ($request->hasFile('file')) {
                $resumeText = $fileParser->extractText($request->file('file'));
            } elseif ($request->filled('raw_text')) {
                $resumeText = $request->input('raw_text');
            } else {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Debes proporcionar un archivo (PDF o TXT) o el texto de tu currículum.',
                ], 422);
            }

            if (empty(trim($resumeText))) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No se pudo extraer texto del archivo o el contenido está vacío.',
                ], 422);
            }

            // Procesar y estructurar con el proveedor de IA activo
            $parsedData = $ai->parseResume($resumeText);

            // Ordenar experiencias cronológicamente de forma descendente (más reciente primero)
            if (!empty($parsedData['content']['experience'])) {
                $parsedData['content']['experience'] = CvDateSorter::sortExperiencesDescending(
                    $parsedData['content']['experience']
                );
            }
            if (!empty($parsedData['content']['education'])) {
                $parsedData['content']['education'] = CvDateSorter::sortEducationDescending(
                    $parsedData['content']['education']
                );
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Currículum analizado con éxito por la IA',
                'data' => [
                    'title' => $parsedData['title'] ?? 'Mi Perfil Profesional',
                    'content' => $parsedData['content'] ?? [],
                    'raw_text' => $resumeText,
                ],
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Error al analizar el currículum: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function downloadHarvardPdf(\Illuminate\Http\Request $request, Resume $resume)
    {
        $personalInfo = $resume->content['personal_info'] ?? [];
        $education = CvDateSorter::sortEducationDescending($resume->content['education'] ?? []);
        $references = $resume->content['references'] ?? [];
        $summary = $resume->content['summary'] ?? '';
        $skills = $resume->content['skills'] ?? [];
        $experiences = CvDateSorter::sortExperiencesDescending($resume->content['experience'] ?? []);

        $singlePage = $request->boolean('single_page', false);
        $fontSize = $request->input('font_size', $singlePage ? '10pt' : '12pt');
        $includePhoto = $request->boolean('include_photo', false);
        $photoShape = in_array($request->input('photo_shape'), ['carnet', 'circle'], true) ? $request->input('photo_shape') : 'carnet';
        $photoPosition = in_array($request->input('photo_position'), ['left', 'right'], true) ? $request->input('photo_position') : 'right';
        $photoDataUri = $includePhoto ? $resume->getPhotoDataUri($photoShape) : null;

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
        $fileName = \Illuminate\Support\Str::slug($candidateName . '-cv-harvard-base') . '.pdf';

        return response($dompdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
        ]);
    }
}

