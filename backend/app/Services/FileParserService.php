<?php

namespace App\Services;

use App\Services\AI\AiService;
use Illuminate\Http\UploadedFile;
use Smalot\PdfParser\Parser as PdfParser;
use Exception;

class FileParserService
{
    public function __construct(
        protected ?AiService $aiService = null
    ) {}

    public function extractText(UploadedFile $file): string
    {
        $mime = strtolower($file->getClientMimeType() ?: $file->getMimeType() ?: '');
        $extension = strtolower($file->getClientOriginalExtension());

        if ($extension === 'txt' || $mime === 'text/plain') {
            return (string) file_get_contents($file->getRealPath());
        }

        if ($extension === 'pdf' || $mime === 'application/pdf') {
            try {
                $parser = new PdfParser();
                $pdf = $parser->parseFile($file->getRealPath());
                return $pdf->getText();
            } catch (Exception $e) {
                throw new Exception("Error al procesar el archivo PDF: " . $e->getMessage());
            }
        }

        // Soporte para imágenes usando el proveedor de IA activo
        $imageExtensions = ['png', 'jpg', 'jpeg', 'webp'];
        $imageMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

        if (in_array($extension, $imageExtensions) || in_array($mime, $imageMimes)) {
            $ai = $this->aiService ?? app(AiService::class);
            return $ai->extractTextFromImage(
                $file->getRealPath(),
                $mime ?: 'image/png'
            );
        }

        throw new Exception("Formato de archivo no soportado. Debe ser PDF, TXT o Imagen (PNG, JPG, WEBP).");
    }
}
