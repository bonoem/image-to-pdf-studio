import type { Rotation } from 'pdf-lib';
import { getExportDimensions, normalizeRotation } from './pageTransforms';
import type { PdfPageInput } from './types';

export async function createImagePdf(
  pages: PdfPageInput[],
  onProgress?: (completed: number, total: number) => void
): Promise<Uint8Array> {
  if (pages.length === 0) {
    throw new Error('Add at least one image before creating a PDF.');
  }

  const { PDFDocument, degrees } = await import('pdf-lib');
  const pdf = await PDFDocument.create();

  for (const [index, pageInput] of pages.entries()) {
    const embeddedImage =
      pageInput.mimeType === 'image/png'
        ? await pdf.embedPng(pageInput.bytes)
        : await pdf.embedJpg(pageInput.bytes);
    const rotation = normalizeRotation(pageInput.rotation);
    const pageSize = getExportDimensions({
      width: pageInput.width,
      height: pageInput.height,
      rotation
    });
    const page = pdf.addPage([pageSize.width, pageSize.height]);

    page.drawImage(embeddedImage, getDrawOptions(pageInput.width, pageInput.height, rotation, degrees));
    onProgress?.(index + 1, pages.length);
  }

  return pdf.save();
}

function getDrawOptions(
  width: number,
  height: number,
  rotation: number,
  makeDegrees: (angle: number) => Rotation
) {
  switch (rotation) {
    case 90:
      return { x: height, y: 0, width, height, rotate: makeDegrees(90) };
    case 180:
      return { x: width, y: height, width, height, rotate: makeDegrees(180) };
    case 270:
      return { x: 0, y: width, width, height, rotate: makeDegrees(270) };
    default:
      return { x: 0, y: 0, width, height, rotate: makeDegrees(0) };
  }
}
