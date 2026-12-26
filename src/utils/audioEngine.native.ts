/**
 * The phone build's audio engine. React Native's bundler picks this file over
 * `audioEngine.ts` (Tone.js, browser-only), so the game code's
 * `import { audioEngine, AudioEngine } from '../utils/audioEngine'` gets the
 * Web Audio synth here with no change to the game code.
 */
import { synth } from '../audio/nativeSynth';
import { noteToFrequency, Synth } from '../audio/synth';
import type { NoteFilter, NoteWithOctave, Octave } from '../types/music';
import { getRandomNote, getRandomNoteFromFilter } from './noteSelection';

/**
 * Extends Synth so code typed against an `AudioEngine` instance (the game
 * strategies take one) sees the synth's methods, and adds the static helpers
 * the game code calls on `AudioEngine`.
 */
export class AudioEngine extends Synth {
  static noteToFrequency(note: NoteWithOctave): number {
    return noteToFrequency(note);
  }

  static getRandomNote(octaveMin: Octave = 3, octaveMax: Octave = 5): NoteWithOctave {
    return getRandomNote(octaveMin, octaveMax);
  }

  static getRandomNoteFromFilter(filter: NoteFilter): NoteWithOctave {
    return getRandomNoteFromFilter(filter);
  }
}

export const audioEngine: AudioEngine = synth;
