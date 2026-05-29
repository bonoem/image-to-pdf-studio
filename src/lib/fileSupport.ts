export type SupportedFileKind = 'browser-image' | 'heic' | 'unsupported';

const browserImageMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/x-ms-bmp'
]);

const browserImageExtensions = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp']);
const heicMimeTypes = new Set(['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence']);
const heicExtensions = new Set(['heic', 'heif']);

export function getSupportedFileKind(file: File): SupportedFileKind {
  const mimeType = file.type.toLowerCase();
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (heicMimeTypes.has(mimeType) || heicExtensions.has(extension)) {
    return 'heic';
  }

  if (browserImageMimeTypes.has(mimeType) || browserImageExtensions.has(extension)) {
    return 'browser-image';
  }

  return 'unsupported';
}

export function isSupportedImageFile(file: File): boolean {
  return getSupportedFileKind(file) !== 'unsupported';
}
