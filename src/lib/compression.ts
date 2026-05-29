import type {
  CompressionPreset,
  CompressionSettingsInput,
  ResolvedCompressionSettings
} from './types';

export const COMPRESSION_PRESETS: CompressionPreset[] = [
  {
    id: 'original',
    label: 'Original',
    quality: 1,
    useCompression: false
  },
  {
    id: 'balanced',
    label: 'Balanced',
    quality: 0.82,
    maxDimension: 2400,
    useCompression: true
  },
  {
    id: 'small',
    label: 'Small',
    quality: 0.66,
    maxDimension: 1800,
    useCompression: true
  },
  {
    id: 'tiny',
    label: 'Tiny',
    quality: 0.48,
    maxDimension: 1200,
    useCompression: true
  }
];

export function resolveCompressionSettings(
  input: CompressionSettingsInput
): ResolvedCompressionSettings {
  const preset =
    COMPRESSION_PRESETS.find((candidate) => candidate.id === input.preset) ?? COMPRESSION_PRESETS[0];

  if (!preset.useCompression) {
    return {
      quality: 1,
      maxDimension: undefined,
      useCompression: false
    };
  }

  return {
    quality: clamp(input.advanced?.quality ?? preset.quality, 0.25, 1),
    maxDimension: input.advanced?.maxDimension ?? preset.maxDimension,
    useCompression: true
  };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;

  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
