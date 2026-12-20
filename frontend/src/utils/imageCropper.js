const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_RAW_SIZE_BYTES = 10 * 1024 * 1024;

function isSupportedImageFile(file) {
  if (!file) return false;
  if (ALLOWED_MIME_TYPES.includes(file.type)) return true;
  const lowerName = (file.name || '').toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer el archivo de imagen seleccionado.'));
    };
    img.src = objectUrl;
  });
}

function renderCroppedCanvas(img, targetWidth, targetHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no soporta procesamiento de imágenes en canvas.');
  }

  // Fondo blanco por si la imagen tiene transparencia (PNG/WEBP)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  const targetRatio = targetWidth / targetHeight;
  const sourceRatio = img.width / img.height;

  let cropWidth;
  let cropHeight;
  let offsetX;
  let offsetY;

  if (sourceRatio > targetRatio) {
    cropHeight = img.height;
    cropWidth = img.height * targetRatio;
    offsetX = (img.width - cropWidth) / 2;
    offsetY = 0;
  } else {
    cropWidth = img.width;
    cropHeight = img.width / targetRatio;
    offsetX = 0;
    // Sesgo ligero hacia arriba para mantener el rostro centrado en retratos
    offsetY = (img.height - cropHeight) * 0.22;
  }

  ctx.drawImage(
    img,
    offsetX,
    offsetY,
    cropWidth,
    cropHeight,
    0,
    0,
    targetWidth,
    targetHeight
  );

  return canvas;
}

function canvasToJpegFile(canvas, filename, quality = 0.88) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('No se pudo optimizar la fotografía.'));
          return;
        }
        resolve(new File([blob], filename, { type: 'image/jpeg' }));
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Valida, recorta y comprime una foto tipo carnet (3:4) y circular (1:1) en el navegador.
 */
export async function processPassportPhoto(file) {
  if (!isSupportedImageFile(file)) {
    throw new Error('Formato no válido. Usa una imagen JPG, PNG o WEBP.');
  }

  if (file.size > MAX_RAW_SIZE_BYTES) {
    throw new Error('La imagen es demasiado pesada (máximo 10 MB antes de optimizar).');
  }

  const img = await loadImageElement(file);
  const carnetCanvas = renderCroppedCanvas(img, 300, 400);
  const squareCanvas = renderCroppedCanvas(img, 320, 320);

  const [carnetFile, squareFile] = await Promise.all([
    canvasToJpegFile(carnetCanvas, 'photo-carnet.jpg'),
    canvasToJpegFile(squareCanvas, 'photo-square.jpg'),
  ]);

  const previewUrl = carnetCanvas.toDataURL('image/jpeg', 0.88);

  return { carnetFile, squareFile, previewUrl };
}
