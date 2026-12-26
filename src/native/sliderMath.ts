/**
 * The arithmetic behind the phone Slider, kept free of React Native so the
 * web test runner can check it.
 */

function decimalsOf(step: number): number {
  const [, fraction = ''] = String(step).split('.');
  return fraction.length;
}

/** Snaps a value onto the slider's steps (counted from `min`) and into [min, max]. */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  const clamped = Math.max(min, Math.min(max, value));
  // Rounding to the step's decimals keeps 0.1 steps from drifting to 1.2000000000000002.
  const tidy = (n: number) => Number(n.toFixed(decimalsOf(step)));
  const snapped = tidy(min + Math.round((clamped - min) / step) * step);
  // When max isn't a whole number of steps from min, rounding up can pass it; take the last step instead.
  return snapped > max ? tidy(snapped - step) : snapped;
}

/** The value under a touch `x` points from the left edge of a track `width` points wide. */
export function valueAtPosition(x: number, width: number, min: number, max: number, step: number): number {
  if (width <= 0) return min;
  const ratio = Math.max(0, Math.min(1, x / width));
  return snapToStep(min + ratio * (max - min), min, max, step);
}

/** How far along the track (0–1) a value sits. */
export function positionOfValue(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}
