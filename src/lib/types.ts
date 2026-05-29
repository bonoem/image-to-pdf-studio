export type RotationDegrees = 0 | 90 | 180 | 270;

export type CompressionPresetId = 'original' | 'balanced' | 'small' | 'tiny';

export interface CompressionPreset {
  id: CompressionPresetId;
  label: string;
  quality: number;
  maxDimension?: number;
  useCompression: boolean;
}

export interface AdvancedCompressionSettings {
  quality?: number;
  maxDimension?: number;
}

export interface CompressionSettingsInput {
  preset: CompressionPresetId;
  advanced?: AdvancedCompressionSettings;
}

export interface ResolvedCompressionSettings {
  quality: number;
  maxDimension?: number;
  useCompression: boolean;
}

export interface FlipState {
  flipX: boolean;
  flipY: boolean;
}

export interface PageTransform extends FlipState {
  rotation: RotationDegrees;
}

export interface ImagePage extends PageTransform {
  id: string;
  name: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  originalSize: number;
  workingSize: number;
  mimeType: string;
}

export interface PdfPageInput extends PageTransform {
  id: string;
  name: string;
  bytes: Uint8Array;
  mimeType: 'image/jpeg' | 'image/png';
  width: number;
  height: number;
}

export interface ImportResult {
  pages: ImagePage[];
  rejected: string[];
}
