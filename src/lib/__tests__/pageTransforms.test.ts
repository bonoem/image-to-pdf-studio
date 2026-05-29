import { describe, expect, it } from 'vitest';
import {
  getExportDimensions,
  normalizeRotation,
  toggleFlipState
} from '../pageTransforms';

describe('page transforms', () => {
  it('normalizes rotations to quarter turns', () => {
    expect(normalizeRotation(90)).toBe(90);
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(-90)).toBe(270);
  });

  it('swaps export dimensions for sideways pages', () => {
    expect(getExportDimensions({ width: 1200, height: 800, rotation: 90 })).toEqual({
      width: 800,
      height: 1200
    });
    expect(getExportDimensions({ width: 1200, height: 800, rotation: 180 })).toEqual({
      width: 1200,
      height: 800
    });
  });

  it('toggles flip axes independently', () => {
    expect(toggleFlipState({ flipX: false, flipY: true }, 'x')).toEqual({
      flipX: true,
      flipY: true
    });
    expect(toggleFlipState({ flipX: true, flipY: true }, 'y')).toEqual({
      flipX: true,
      flipY: false
    });
  });
});
