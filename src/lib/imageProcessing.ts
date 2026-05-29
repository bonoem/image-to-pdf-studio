import { getSupportedFileKind } from './fileSupport';
import { getExportDimensions } from './pageTransforms';
import type { ImagePage, PdfPageInput, ResolvedCompressionSettings } from './types';

const pdfNativeMimeTypes = new Set(['image/jpeg', 'image/png']);

export async function createImagePage(file: File): Promise<ImagePage> {
  const kind = getSupportedFileKind(file);

  if (kind === 'unsupported') {
    throw new Error(`${file.name} is not a supported image.`);
  }

  const workingFile = kind === 'heic' ? await convertHeicToJpeg(file) : file;
  const dimensions = await readImageDimensions(workingFile);

  return {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: file.name,
    file: workingFile,
    previewUrl: URL.createObjectURL(workingFile),
    width: dimensions.width,
    height: dimensions.height,
    originalSize: file.size,
    workingSize: workingFile.size,
    mimeType: workingFile.type || 'image/jpeg',
    rotation: 0,
    flipX: false,
    flipY: false
  };
}

export function cloneImagePage(page: ImagePage): ImagePage {
  return {
    ...page,
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    previewUrl: URL.createObjectURL(page.file)
  };
}

export async function renderPageForPdf(
  page: ImagePage,
  settings: ResolvedCompressionSettings
): Promise<PdfPageInput> {
  const hasTransform = page.rotation !== 0 || page.flipX || page.flipY;
  const canEmbedOriginal =
    !settings.useCompression && !hasTransform && pdfNativeMimeTypes.has(page.mimeType.toLowerCase());

  if (canEmbedOriginal) {
    return {
      id: page.id,
      name: page.name,
      bytes: new Uint8Array(await page.file.arrayBuffer()),
      mimeType: page.mimeType.toLowerCase() === 'image/png' ? 'image/png' : 'image/jpeg',
      width: page.width,
      height: page.height,
      rotation: 0,
      flipX: false,
      flipY: false
    };
  }

  const rendered = await renderToCanvas(page, settings);
  const mimeType = shouldKeepPng(page, settings) ? 'image/png' : 'image/jpeg';
  const blob = await canvasToBlob(rendered.canvas, mimeType, settings.quality);

  return {
    id: page.id,
    name: page.name,
    bytes: new Uint8Array(await blob.arrayBuffer()),
    mimeType,
    width: rendered.width,
    height: rendered.height,
    rotation: 0,
    flipX: false,
    flipY: false
  };
}

export function revokePagePreview(page: ImagePage) {
  URL.revokeObjectURL(page.previewUrl);
}

async function convertHeicToJpeg(file: File): Promise<File> {
  const { heicTo } = await import('heic-to');
  const blob = await heicTo({
    blob: file,
    type: 'image/jpeg',
    quality: 0.92
  });

  return new File([blob], file.name.replace(/\.(heic|heif)$/i, '.jpg'), {
    type: 'image/jpeg',
    lastModified: file.lastModified
  });
}

async function renderToCanvas(page: ImagePage, settings: ResolvedCompressionSettings) {
  const compressedFile = settings.useCompression ? await compressImage(page, settings) : page.file;
  const image = await loadImageElement(compressedFile);
  const naturalWidth = image.naturalWidth || page.width;
  const naturalHeight = image.naturalHeight || page.height;
  const dimensions = getExportDimensions({
    width: naturalWidth,
    height: naturalHeight,
    rotation: page.rotation
  });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas rendering is not available in this browser.');
  }

  canvas.width = Math.max(1, Math.round(dimensions.width));
  canvas.height = Math.max(1, Math.round(dimensions.height));
  context.save();
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((page.rotation * Math.PI) / 180);
  context.scale(page.flipX ? -1 : 1, page.flipY ? -1 : 1);
  context.drawImage(image, -naturalWidth / 2, -naturalHeight / 2, naturalWidth, naturalHeight);
  context.restore();

  return {
    canvas,
    width: canvas.width,
    height: canvas.height
  };
}

async function compressImage(page: ImagePage, settings: ResolvedCompressionSettings) {
  const { default: imageCompression } = await import('browser-image-compression');

  return imageCompression(page.file, {
    initialQuality: settings.quality,
    maxWidthOrHeight: settings.maxDimension,
    useWebWorker: true,
    fileType: shouldKeepPng(page, settings) ? 'image/png' : 'image/jpeg'
  });
}

function shouldKeepPng(page: ImagePage, settings: ResolvedCompressionSettings) {
  return !settings.useCompression && page.mimeType.toLowerCase() === 'image/png';
}

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return loadImageElement(file).then((image) => ({
    width: image.naturalWidth,
    height: image.naturalHeight
  }));
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`${file.name} could not be decoded by this browser.`));
    };
    image.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/jpeg' | 'image/png',
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }

        reject(new Error('The browser could not prepare an image for PDF export.'));
      },
      mimeType,
      mimeType === 'image/jpeg' ? quality : undefined
    );
  });
}
