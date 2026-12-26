import { describe, it, expect } from 'vitest';
import { positionOfValue, snapToStep, valueAtPosition } from './sliderMath';

describe('snapToStep', () => {
  it('rounds to the nearest step counted from min', () => {
    expect(snapToStep(12, 5, 100, 5)).toBe(10);
    expect(snapToStep(13, 5, 100, 5)).toBe(15);
  });

  it('clamps into the range', () => {
    expect(snapToStep(-3, 0, 100, 1)).toBe(0);
    expect(snapToStep(140, 0, 100, 1)).toBe(100);
  });

  it('keeps decimal steps free of floating-point noise', () => {
    expect(snapToStep(1.2000000000000002, 0.5, 5, 0.1)).toBe(1.2);
    expect(snapToStep(0.5 + 7 * 0.1, 0.5, 5, 0.1)).toBe(1.2);
  });

  it('reaches max on a decimal step', () => {
    expect(snapToStep(5, 0.5, 5, 0.1)).toBe(5);
  });

  it('never passes max when the range is not a whole number of steps', () => {
    expect(snapToStep(100, 5, 100, 10)).toBe(95);
  });
});

describe('valueAtPosition', () => {
  it('maps the ends and middle of the track', () => {
    expect(valueAtPosition(0, 200, 1, 30, 1)).toBe(1);
    expect(valueAtPosition(200, 200, 1, 30, 1)).toBe(30);
    expect(valueAtPosition(100, 200, 0, 100, 1)).toBe(50);
  });

  it('clamps touches dragged past either end', () => {
    expect(valueAtPosition(-40, 200, 0, 100, 1)).toBe(0);
    expect(valueAtPosition(400, 200, 0, 100, 1)).toBe(100);
  });

  it('returns min before the track has been measured', () => {
    expect(valueAtPosition(50, 0, 3, 50, 1)).toBe(3);
  });
});

describe('positionOfValue', () => {
  it('is the inverse of valueAtPosition on a step', () => {
    expect(positionOfValue(50, 0, 100)).toBe(0.5);
    expect(positionOfValue(0.5, 0.5, 5)).toBe(0);
    expect(positionOfValue(5, 0.5, 5)).toBe(1);
  });

  it('stays on the track for values outside the range', () => {
    expect(positionOfValue(-1, 0, 100)).toBe(0);
    expect(positionOfValue(101, 0, 100)).toBe(1);
  });
});
