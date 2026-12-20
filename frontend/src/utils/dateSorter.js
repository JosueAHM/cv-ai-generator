/**
 * Utilidad para ordenar experiencias laborales de forma cronológica descendente
 * (la experiencia más reciente o actual de primero).
 */

export function calculatePeriodScore(period = '') {
  if (!period || typeof period !== 'string') return 0;
  const lower = period.toLowerCase().trim();

  // 1. Detectar si el cargo es actual / vigente
  const isCurrent = /(presente|actual|actualidad|present|current|hoy|now|vigente)/i.test(lower);

  // 2. Extraer años de 4 dígitos (1900 - 2099)
  const yearMatches = lower.match(/\b(19\d\d|20\d\d)\b/g);
  const years = yearMatches ? yearMatches.map(Number) : [];

  // 3. Extraer años de 2 dígitos si no hay de 4 (ej. 05/22 - 08/24)
  if (years.length === 0) {
    const shortMatches = [...lower.matchAll(/\b(?:0[1-9]|1[0-2])[\/\-](\d{2})\b/g)];
    if (shortMatches.length > 0) {
      shortMatches.forEach((m) => {
        const val = Number(m[1]);
        years.push(val > 50 ? 1900 + val : 2000 + val);
      });
    }
  }

  let startYear = 0;
  let endYear = 0;

  if (isCurrent) {
    endYear = 9999;
    startYear = years.length > 0 ? years[years.length - 1] : 9999;
  } else if (years.length >= 2) {
    startYear = years[0];
    endYear = years[years.length - 1];
  } else if (years.length === 1) {
    startYear = years[0];
    endYear = years[0];
  } else {
    return 0;
  }

  // 4. Extracción de mes para desempatar periodos con el mismo año
  const months = {
    dic: 12, dec: 12,
    nov: 11,
    oct: 10,
    sep: 9, sept: 9,
    ago: 8, aug: 8,
    jul: 7,
    jun: 6,
    may: 5,
    abr: 4, apr: 4,
    mar: 3,
    feb: 2,
    ene: 1, jan: 1,
  };

  let monthScore = 0;
  for (const [key, val] of Object.entries(months)) {
    if (lower.includes(key)) {
      monthScore = val;
      break;
    }
  }

  if (monthScore === 0) {
    const slashMonth = lower.match(/(0[1-9]|1[0-2])\s*[\/\-]\s*(?:19|20)?\d{2}/);
    if (slashMonth) {
      monthScore = Number(slashMonth[1]);
    }
  }

  return (endYear * 1000000) + (startYear * 1000) + monthScore;
}

export function sortExperiencesDescending(experiences = []) {
  if (!Array.isArray(experiences) || experiences.length <= 1) return experiences;

  const indexed = experiences.map((exp, originalIndex) => ({
    originalIndex,
    data: exp,
  }));

  indexed.sort((a, b) => {
    const scoreA = calculatePeriodScore(a.data?.period);
    const scoreB = calculatePeriodScore(b.data?.period);

    if (scoreA !== scoreB) {
      return scoreB - scoreA; // Mayor puntuación (más reciente) primero
    }

    return a.originalIndex - b.originalIndex;
  });

  return indexed.map((item) => item.data);
}

export function sortEducationDescending(education = []) {
  if (!Array.isArray(education) || education.length <= 1) return education;

  const indexed = education.map((edu, originalIndex) => ({
    originalIndex,
    data: edu,
  }));

  indexed.sort((a, b) => {
    const scoreA = calculatePeriodScore(a.data?.period);
    const scoreB = calculatePeriodScore(b.data?.period);

    if (scoreA !== scoreB) {
      return scoreB - scoreA;
    }

    return a.originalIndex - b.originalIndex;
  });

  return indexed.map((item) => item.data);
}
