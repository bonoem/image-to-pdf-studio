import type { FlipState, RotationDegrees } from './types';

interface DimensionsWithRotation {
  width: number;
  height: number;
  rotation: number;
}

export function normalizeRotation(rotation: number): RotationDegrees {
  const normalized = ((rotation % 360) + 360) % 360;
  const quarterTurn = Math.round(normalized / 90) * 90;

  return (quarterTurn === 360 ? 0 : quarterTurn) as RotationDegrees;
}

export function getExportDimensions({ width, height, rotation }: DimensionsWithRotation) {
  const normalized = normalizeRotation(rotation);

  if (normalized === 90 || normalized === 270) {
    return { width: height, height: width };
  }

  return { width, height };
}

export function toggleFlipState(state: FlipState, axis: 'x' | 'y'): FlipState {
  return axis === 'x'
    ? { ...state, flipX: !state.flipX }
    : { ...state, flipY: !state.flipY };
}

export function transformStyle({
  rotation,
  flipX,
  flipY
}: {
  rotation: RotationDegrees;
  flipX: boolean;
  flipY: boolean;
}) {
  return `rotate(${rotation}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`;
}
