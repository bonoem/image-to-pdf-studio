import { describe, expect, it } from 'vitest';
import { getSupportedFileKind, isSupportedImageFile } from '../fileSupport';

describe('file support', () => {
  it('accepts common browser image formats and HEIC variants', () => {
    expect(isSupportedImageFile(new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'scan.webp', { type: 'image/webp' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'iphone.HEIC', { type: '' }))).toBe(true);
    expect(isSupportedImageFile(new File(['x'], 'image.heif', { type: 'image/heif' }))).toBe(true);
  });

  it('rejects non-image files', () => {
    expect(isSupportedImageFile(new File(['x'], 'notes.txt', { type: 'text/plain' }))).toBe(false);
    expect(getSupportedFileKind(new File(['x'], 'vector.svg', { type: 'image/svg+xml' }))).toBe(
      'unsupported'
    );
  });
});
