import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createImagePdf } from '../pdfExport';
import type { PdfPageInput } from '../types';

const onePixelPng = Uint8Array.from([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6,
  0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 218, 99, 252, 207, 192, 240, 31,
  0, 5, 0, 1, 255, 137, 153, 61, 29, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130
]);

describe('PDF export', () => {
  it('creates one auto-fit PDF page per image in order', async () => {
    const pages: PdfPageInput[] = [
      {
        id: 'first',
        name: 'first.png',
        bytes: onePixelPng,
        mimeType: 'image/png',
        width: 100,
        height: 50,
        rotation: 0,
        flipX: false,
        flipY: false
      },
      {
        id: 'second',
        name: 'second.png',
        bytes: onePixelPng,
        mimeType: 'image/png',
        width: 50,
        height: 100,
        rotation: 90,
        flipX: false,
        flipY: false
      }
    ];

    const pdfBytes = await createImagePdf(pages);
    const pdf = await PDFDocument.load(pdfBytes);

    expect(pdf.getPageCount()).toBe(2);
    expect(pdf.getPage(0).getSize()).toEqual({ width: 100, height: 50 });
    expect(pdf.getPage(1).getSize()).toEqual({ width: 100, height: 50 });
  });
});
