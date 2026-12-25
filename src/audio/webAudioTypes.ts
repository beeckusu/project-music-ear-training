/**
 * The slice of the Web Audio API the synth uses.
 *
 * Both the browser's own `AudioContext` and `react-native-audio-api`'s
 * `AudioContext` fit these shapes, so the synth runs unchanged on the web and
 * on the phone. Declared here rather than taken from the DOM types because the
 * phone build has no DOM types to take them from.
 */

export type WaveShape = 'sine' | 'square' | 'sawtooth' | 'triangle';

export interface ParamLike {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
  exponentialRampToValueAtTime(value: number, time: number): unknown;
  cancelScheduledValues(time: number): unknown;
}

export interface NodeLike {
  connect(destination: NodeLike | ParamLike): unknown;
  disconnect(): unknown;
}

// `type` is `string` on the nodes below because each platform's own union is
// wider than what the synth sets (`'custom'`, `'highpass'`, …), and a wider
// union only fits into an interface whose field is at least as wide.
export interface OscillatorLike extends NodeLike {
  type: string;
  frequency: ParamLike;
  start(when?: number): unknown;
  stop(when?: number): unknown;
}

export interface GainLike extends NodeLike {
  gain: ParamLike;
}

export interface FilterLike extends NodeLike {
  type: string;
  frequency: ParamLike;
  Q: ParamLike;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly state: string;
  readonly destination: NodeLike;
  createOscillator(): OscillatorLike;
  createGain(): GainLike;
  createBiquadFilter(): FilterLike;
  resume(): Promise<unknown>;
}
