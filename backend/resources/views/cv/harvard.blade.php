<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>{{ $personalInfo['name'] ?? 'Curriculum Vitae' }} - Formato Harvard A4</title>
    @php
        $isSinglePage = !empty($singlePage) && $singlePage == true;
        $baseFontSize = $fontSize ?? ($isSinglePage ? '10pt' : '12pt');
        $bodyLineHeight = $isSinglePage ? '1.2' : '1.35';
        $entryMargin = $isSinglePage ? '5pt' : '8pt';
        $sectionMarginTop = $isSinglePage ? '7pt' : '10pt';
        $pageMargin = $isSinglePage ? '10mm 15mm 10mm 15mm' : '15mm 15mm 15mm 15mm';

        // Asegurar que la última experiencia se muestre primero y en orden descendente
        if (!empty($experiences) && is_array($experiences)) {
            $experiences = \App\Services\CvDateSorter::sortExperiencesDescending($experiences);
        }
        if (!empty($education) && is_array($education)) {
            $education = \App\Services\CvDateSorter::sortEducationDescending($education);
        }
    @endphp
    <style>
        @page {
            margin: {{ $pageMargin }};
            size: a4 portrait;
        }
        body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: {{ $baseFontSize }};
            line-height: {{ $bodyLineHeight }};
            color: #111111;
            margin: 0;
            padding: 0;
        }
        .header {
            text-align: center;
            margin-bottom: {{ $isSinglePage ? '8pt' : '12pt' }};
        }
        .name {
            font-size: {{ $isSinglePage ? '18pt' : '20pt' }};
            font-weight: bold;
            letter-spacing: 0.5pt;
            text-transform: uppercase;
            margin: 0 0 2pt 0;
        }
        .headline {
            font-size: {{ $isSinglePage ? '10.5pt' : '12pt' }};
            font-style: italic;
            color: #222222;
            margin: 0 0 3pt 0;
        }
        .contact-info {
            font-size: {{ $isSinglePage ? '9pt' : '10pt' }};
            color: #333333;
        }
        .section-heading {
            font-size: {{ $isSinglePage ? '11pt' : '12pt' }};
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.5pt;
            border-bottom: 1.5px solid #111111;
            padding-bottom: 1.5pt;
            margin-top: {{ $sectionMarginTop }};
            margin-bottom: {{ $isSinglePage ? '4pt' : '6pt' }};
        }
        .entry {
            margin-bottom: {{ $entryMargin }};
        }
        .table-cell-left {
            text-align: left;
            width: 70%;
        }
        .table-cell-right {
            text-align: right;
            width: 30%;
            white-space: nowrap;
        }
        .company-name {
            font-weight: bold;
            font-size: {{ $baseFontSize }};
        }
        .job-title {
            font-style: italic;
            font-size: {{ $isSinglePage ? '9.5pt' : '11pt' }};
        }
        .dates {
            font-style: italic;
            font-size: {{ $isSinglePage ? '9pt' : '10.5pt' }};
            color: #333333;
        }
        ul.bullet-list {
            margin: 2pt 0 0 14pt;
            padding: 0;
            list-style-type: disc;
        }
        ul.bullet-list li {
            font-size: {{ $isSinglePage ? '9pt' : '10.5pt' }};
            line-height: {{ $isSinglePage ? '1.2' : '1.3' }};
            margin-bottom: {{ $isSinglePage ? '1.5pt' : '2.5pt' }};
            text-align: justify;
        }
        .skills-paragraph {
            font-size: {{ $isSinglePage ? '9.5pt' : '11pt' }};
            line-height: {{ $isSinglePage ? '1.25' : '1.35' }};
            margin: 0;
        }
        .skills-label {
            font-weight: bold;
        }
    </style>
</head>
<body>

    <!-- ENCABEZADO HARVARD -->
    @php
        $contacts = [];
        if (!empty($personalInfo['location'])) $contacts[] = $personalInfo['location'];
        if (!empty($personalInfo['phone'])) $contacts[] = $personalInfo['phone'];
        if (!empty($personalInfo['email'])) $contacts[] = $personalInfo['email'];
        if (!empty($personalInfo['linkedin'])) $contacts[] = $personalInfo['linkedin'];
        if (!empty($personalInfo['website'])) $contacts[] = $personalInfo['website'];

        $hasPhoto = !empty($photoDataUri);
        $activePhotoShape = ($photoShape ?? 'carnet') === 'circle' ? 'circle' : 'carnet';
        $activePhotoPosition = ($photoPosition ?? 'right') === 'left' ? 'left' : 'right';

        if ($activePhotoShape === 'circle') {
            $photoWidth = $isSinglePage ? '21mm' : '24mm';
            $photoHeight = $isSinglePage ? '21mm' : '24mm';
            $photoRadius = '50%';
        } else {
            $photoWidth = $isSinglePage ? '19mm' : '22mm';
            $photoHeight = $isSinglePage ? '25.3mm' : '29.3mm';
            $photoRadius = '2pt';
        }
    @endphp

    @if($hasPhoto)
        <table style="width: 100%; border-collapse: collapse; margin-bottom: {{ $isSinglePage ? '8pt' : '12pt' }};">
            <tr>
                @if($activePhotoPosition === 'left')
                    <td style="width: {{ $photoWidth }}; vertical-align: middle; padding-right: 12pt;">
                        <img
                            src="{{ $photoDataUri }}"
                            alt="Foto de {{ $personalInfo['name'] ?? 'Candidato' }}"
                            style="width: {{ $photoWidth }}; height: {{ $photoHeight }}; border-radius: {{ $photoRadius }}; border: 1px solid #cbd5e1; display: block;"
                        />
                    </td>
                    <td style="vertical-align: middle; text-align: left;">
                        <h1 class="name">{{ $personalInfo['name'] ?? 'Candidato' }}</h1>
                        @if(!empty($personalInfo['title']))
                            <div class="headline">{{ $personalInfo['title'] }}</div>
                        @endif
                        <div class="contact-info">
                            {{ implode(' • ', $contacts) }}
                        </div>
                    </td>
                @else
                    <td style="vertical-align: middle; text-align: left;">
                        <h1 class="name">{{ $personalInfo['name'] ?? 'Candidato' }}</h1>
                        @if(!empty($personalInfo['title']))
                            <div class="headline">{{ $personalInfo['title'] }}</div>
                        @endif
                        <div class="contact-info">
                            {{ implode(' • ', $contacts) }}
                        </div>
                    </td>
                    <td style="width: {{ $photoWidth }}; vertical-align: middle; text-align: right; padding-left: 12pt;">
                        <img
                            src="{{ $photoDataUri }}"
                            alt="Foto de {{ $personalInfo['name'] ?? 'Candidato' }}"
                            style="width: {{ $photoWidth }}; height: {{ $photoHeight }}; border-radius: {{ $photoRadius }}; border: 1px solid #cbd5e1; display: block; margin-left: auto;"
                        />
                    </td>
                @endif
            </tr>
        </table>
    @else
        <div class="header">
            <h1 class="name">{{ $personalInfo['name'] ?? 'Candidato' }}</h1>
            @if(!empty($personalInfo['title']))
                <div class="headline">{{ $personalInfo['title'] }}</div>
            @endif
            <div class="contact-info">
                {{ implode(' • ', $contacts) }}
            </div>
        </div>
    @endif

    <!-- RESUMEN PROFESIONAL OPTIMIZADO -->
    @if(!empty($summary))
        <div class="section-heading">Resumen Profesional</div>
        <p style="margin: 0 0 {{ $isSinglePage ? '3pt' : '5pt' }} 0; text-align: justify; font-size: {{ $isSinglePage ? '9.5pt' : '11pt' }};">
            {{ $summary }}
        </p>
    @endif

    <!-- EXPERIENCIA LABORAL RELEVANTE -->
    @if(!empty($experiences) && count($experiences) > 0)
        <div class="section-heading">Experiencia Laboral</div>
        @foreach($experiences as $exp)
            <div class="entry">
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td class="table-cell-left">
                            <span class="company-name">{{ $exp['company'] ?? '' }}</span>
                            @if(!empty($exp['role']))
                                &mdash; <span class="job-title">{{ $exp['role'] }}</span>
                            @endif
                        </td>
                        <td class="table-cell-right">
                            <span class="dates">{{ $exp['period'] ?? '' }}</span>
                        </td>
                    </tr>
                </table>

                @php
                    $achievements = $exp['achievements'] ?? $exp['highlights'] ?? [];
                @endphp
                @if(!empty($achievements))
                    <ul class="bullet-list">
                        @foreach($achievements as $achievement)
                            <li>{{ $achievement }}</li>
                        @endforeach
                    </ul>
                @endif
            </div>
        @endforeach
    @endif

    <!-- EDUCACIÓN -->
    @if(!empty($education) && count($education) > 0)
        <div class="section-heading">Educación</div>
        @foreach($education as $edu)
            <div class="entry">
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td class="table-cell-left">
                            <span class="company-name">{{ $edu['institution'] ?? '' }}</span>
                            @if(!empty($edu['degree']))
                                &mdash; <span class="job-title">{{ $edu['degree'] }}</span>
                            @endif
                        </td>
                        <td class="table-cell-right">
                            <span class="dates">{{ $edu['period'] ?? '' }}</span>
                        </td>
                    </tr>
                </table>
            </div>
        @endforeach
    @endif

    <!-- HABILIDADES CLAVE -->
    @if(!empty($skills) && count($skills) > 0)
        <div class="section-heading">Habilidades Técnicas y Competencias</div>
        <p class="skills-paragraph">
            <span class="skills-label">Habilidades Priorizadas:</span> {{ implode(', ', $skills) }}.
        </p>
    @endif

    <!-- REFERENCIAS PERSONALES -->
    @if(!empty($references) && count($references) > 0)
        <div class="section-heading">Referencias Personales y Laborales</div>
        <table style="width: 100%; border-collapse: collapse; margin-top: 3pt;">
            @foreach(array_chunk($references, 2) as $row)
                <tr>
                    @foreach($row as $ref)
                        <td style="width: 50%; vertical-align: top; padding-bottom: 5pt; padding-right: 8pt;">
                            <div style="font-weight: bold; font-size: {{ $isSinglePage ? '9.5pt' : '11pt' }}; color: #000;">
                                {{ $ref['name'] ?? '' }}
                            </div>
                            @if(!empty($ref['role']) || !empty($ref['company']))
                                <div style="font-style: italic; font-size: {{ $isSinglePage ? '8.5pt' : '9.5pt' }}; color: #333;">
                                    {{ $ref['role'] ?? '' }}{{ !empty($ref['role']) && !empty($ref['company']) ? ' — ' : '' }}{{ $ref['company'] ?? '' }}
                                </div>
                            @endif
                            @if(!empty($ref['relation']))
                                <div style="font-size: {{ $isSinglePage ? '8pt' : '9pt' }}; color: #555;">
                                    Relación: {{ $ref['relation'] }}
                                </div>
                            @endif
                            <div style="font-size: {{ $isSinglePage ? '8pt' : '9pt' }}; color: #444;">
                                @if(!empty($ref['phone'])) Tel: {{ $ref['phone'] }} @endif
                                @if(!empty($ref['phone']) && !empty($ref['email'])) • @endif
                                @if(!empty($ref['email'])) Email: {{ $ref['email'] }} @endif
                            </div>
                        </td>
                    @endforeach
                    @if(count($row) === 1)
                        <td style="width: 50%;"></td>
                    @endif
                </tr>
            @endforeach
        </table>
    @endif

</body>
</html>
