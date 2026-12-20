<?php

namespace Tests\Feature;

use App\Models\JobAnalysis;
use App\Models\JobVacancy;
use App\Models\Resume;
use App\Models\TailoredResume;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ResumePhotoTest extends TestCase
{
    use RefreshDatabase;

    private const ONE_BY_ONE_JPEG_BASE64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

    private function createSampleResume(): Resume
    {
        return Resume::create([
            'title' => 'Backend Developer',
            'is_base' => true,
            'content' => [
                'personal_info' => [
                    'name' => 'Ana Torres',
                    'title' => 'Senior Laravel Developer',
                    'email' => 'ana@example.com',
                    'phone' => '+57 300 000 0000',
                    'location' => 'Bogotá, Colombia',
                ],
                'summary' => 'Desarrolladora backend con 6 años de experiencia.',
                'skills' => ['PHP', 'Laravel', 'SQLite'],
                'experience' => [],
                'education' => [],
            ],
        ]);
    }

    private function fakePhotoUpload(string $filename = 'photo.jpg'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            $filename,
            base64_decode(self::ONE_BY_ONE_JPEG_BASE64)
        );
    }

    public function test_upload_and_serve_carnet_and_circle_photos(): void
    {
        Storage::fake('local');
        $resume = $this->createSampleResume();

        $response = $this->postJson("/api/v1/resumes/{$resume->id}/photo", [
            'photo' => $this->fakePhotoUpload('carnet.jpg'),
            'photo_square' => $this->fakePhotoUpload('square.jpg'),
        ]);

        $response->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'id' => $resume->id,
                    'has_photo' => true,
                ],
            ]);

        $fresh = $resume->fresh();
        $this->assertNotNull($fresh->photo_path);
        $this->assertNotNull($fresh->photo_square_path);
        Storage::disk('local')->assertExists($fresh->photo_path);
        Storage::disk('local')->assertExists($fresh->photo_square_path);

        $this->get("/api/v1/resumes/{$resume->id}/photo?shape=carnet")->assertOk();
        $this->get("/api/v1/resumes/{$resume->id}/photo?shape=circle")->assertOk();
    }

    public function test_replacing_photo_deletes_previous_files(): void
    {
        Storage::fake('local');
        $resume = $this->createSampleResume();

        $this->postJson("/api/v1/resumes/{$resume->id}/photo", [
            'photo' => $this->fakePhotoUpload('old-carnet.jpg'),
            'photo_square' => $this->fakePhotoUpload('old-square.jpg'),
        ])->assertOk();

        $oldResume = $resume->fresh();
        $oldCarnet = $oldResume->photo_path;
        $oldSquare = $oldResume->photo_square_path;

        $this->postJson("/api/v1/resumes/{$resume->id}/photo", [
            'photo' => $this->fakePhotoUpload('new-carnet.jpg'),
            'photo_square' => $this->fakePhotoUpload('new-square.jpg'),
        ])->assertOk();

        $newResume = $resume->fresh();
        Storage::disk('local')->assertMissing($oldCarnet);
        Storage::disk('local')->assertMissing($oldSquare);
        Storage::disk('local')->assertExists($newResume->photo_path);
        Storage::disk('local')->assertExists($newResume->photo_square_path);
    }

    public function test_deleting_photo_and_deleting_resume_cleans_up_storage(): void
    {
        Storage::fake('local');
        $resume = $this->createSampleResume();

        $this->postJson("/api/v1/resumes/{$resume->id}/photo", [
            'photo' => $this->fakePhotoUpload('carnet.jpg'),
            'photo_square' => $this->fakePhotoUpload('square.jpg'),
        ])->assertOk();

        $saved = $resume->fresh();
        $carnetPath = $saved->photo_path;
        $squarePath = $saved->photo_square_path;

        $this->deleteJson("/api/v1/resumes/{$resume->id}/photo")
            ->assertOk()
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'has_photo' => false,
                ],
            ]);

        Storage::disk('local')->assertMissing($carnetPath);
        Storage::disk('local')->assertMissing($squarePath);

        $this->postJson("/api/v1/resumes/{$resume->id}/photo", [
            'photo' => $this->fakePhotoUpload('carnet-2.jpg'),
            'photo_square' => $this->fakePhotoUpload('square-2.jpg'),
        ])->assertOk();

        $savedAgain = $resume->fresh();
        $carnetPath2 = $savedAgain->photo_path;
        $squarePath2 = $savedAgain->photo_square_path;

        $this->deleteJson("/api/v1/resumes/{$resume->id}")->assertOk();

        Storage::disk('local')->assertMissing($carnetPath2);
        Storage::disk('local')->assertMissing($squarePath2);
    }

    public function test_non_image_upload_is_rejected_with_422(): void
    {
        Storage::fake('local');
        $resume = $this->createSampleResume();

        $textFile = UploadedFile::fake()->create('cv.txt', 10, 'text/plain');

        $this->postJson("/api/v1/resumes/{$resume->id}/photo", [
            'photo' => $textFile,
        ])->assertStatus(422);
    }

    public function test_harvard_view_and_pdf_download_respect_strict_ats_and_photo_modes(): void
    {
        Storage::fake('local');
        $resume = $this->createSampleResume();

        $this->postJson("/api/v1/resumes/{$resume->id}/photo", [
            'photo' => $this->fakePhotoUpload('carnet.jpg'),
            'photo_square' => $this->fakePhotoUpload('square.jpg'),
        ])->assertOk();

        $vacancy = JobVacancy::create([
            'title' => 'Backend Engineer',
            'company' => 'Acme',
            'raw_description' => 'Buscamos Laravel Developer.',
        ]);

        $analysis = JobAnalysis::create([
            'resume_id' => $resume->id,
            'job_vacancy_id' => $vacancy->id,
            'match_score' => 92,
            'strengths' => ['Laravel'],
            'gaps' => [],
            'recommendations' => [],
        ]);

        $tailored = TailoredResume::create([
            'job_analysis_id' => $analysis->id,
            'summary_optimized' => 'Perfil optimizado.',
            'content' => [
                'summary' => 'Perfil optimizado.',
                'skills' => ['PHP', 'Laravel'],
                'highlighted_experiences' => [],
            ],
        ]);

        $freshResume = $resume->fresh();

        $strictHtml = view('cv.harvard', [
            'personalInfo' => $freshResume->content['personal_info'],
            'summary' => 'Perfil optimizado.',
            'experiences' => [],
            'education' => [],
            'skills' => ['PHP', 'Laravel'],
            'references' => [],
            'singlePage' => false,
            'fontSize' => '12pt',
            'photoDataUri' => null,
        ])->render();
        $this->assertStringNotContainsString('<img', $strictHtml);

        $photoHtml = view('cv.harvard', [
            'personalInfo' => $freshResume->content['personal_info'],
            'summary' => 'Perfil optimizado.',
            'experiences' => [],
            'education' => [],
            'skills' => ['PHP', 'Laravel'],
            'references' => [],
            'singlePage' => false,
            'fontSize' => '12pt',
            'photoDataUri' => $freshResume->getPhotoDataUri('circle'),
            'photoShape' => 'circle',
            'photoPosition' => 'left',
        ])->render();
        $this->assertStringContainsString('<img', $photoHtml);
        $this->assertStringContainsString('border-radius: 50%', $photoHtml);

        $strictPdf = $this->get("/api/v1/tailored-resumes/{$tailored->id}/pdf?include_photo=0");
        $strictPdf->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        $carnetPdf = $this->get("/api/v1/tailored-resumes/{$tailored->id}/pdf?include_photo=1&photo_shape=carnet&photo_position=right");
        $carnetPdf->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        $circlePdf = $this->get("/api/v1/tailored-resumes/{$tailored->id}/pdf?include_photo=1&photo_shape=circle&photo_position=left");
        $circlePdf->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');
    }
}
