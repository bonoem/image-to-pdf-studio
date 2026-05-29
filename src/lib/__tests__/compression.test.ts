import { describe, expect, it } from 'vitest';
import { COMPRESSION_PRESETS, resolveCompressionSettings } from '../compression';

describe('compression settings', () => {
  it('keeps originals untouched by default', () => {
    expect(resolveCompressionSettings({ preset: 'original' })).toEqual({
      quality: 1,
      maxDimension: undefined,
      useCompression: false
    });
  });

  it('resolves simple presets to quality and dimensions', () => {
    expect(COMPRESSION_PRESETS.map((preset) => preset.id)).toEqual([
      'original',
      'balanced',
      'small',
      'tiny'
    ]);
    expect(resolveCompressionSettings({ preset: 'small' })).toEqual({
      quality: 0.66,
      maxDimension: 1800,
      useCompression: true
    });
  });

  it('allows advanced settings to override presets', () => {
    expect(
      resolveCompressionSettings({
        preset: 'balanced',
        advanced: { quality: 0.5, maxDimension: 1400 }
      })
    ).toEqual({
      quality: 0.5,
      maxDimension: 1400,
      useCompression: true
    });
  });
});
