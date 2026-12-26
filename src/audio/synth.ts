import type { Chord, NoteWithOctave } from '../types/music';
import { ALL_NOTES, InstrumentType } from '../types/music';
import type { AudioContextLike, GainLike, NodeLike, OscillatorLike, WaveShape } from './webAudioTypes';

/**
 * Generates the app's notes and chords from oscillators, with no recordings.
 *
 * It replaces Tone.js with the plain Web Audio API, so the same code runs in
 * the browser and on the phone (through `react-native-audio-api`). Its methods
 * match the Tone.js-based `AudioEngine` in `src/utils/audioEngine.ts`, and each
 * instrument copies the Tone.js defaults that engine used, so the two sound
 * alike.
 */

/** Seconds; `sustain` is a fraction of the peak level. */
interface Envelope {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

interface InstrumentPreset {
  wave: WaveShape;
  envelope: Envelope;
  /** One note at a time: a new note cuts off the one still sounding. */
  monophonic: boolean;
  /** Frequency modulation, for a brighter, bell-like tone. */
  fm?: { harmonicity: number; modulationIndex: number; modulatorWave: WaveShape; rampUp: number };
  /** A low-pass filter that opens at the start of each note, then settles. */
  filter?: { baseFrequency: number; octaves: number; q: number; attack: number; decay: number; sustain: number };
}

// Values are Tone.js 15's defaults for the instrument each one stood in for.
const TONE_SYNTH: InstrumentPreset = {
  wave: 'triangle',
  envelope: { attack: 0.005, decay: 0.1, sustain: 0.3, release: 1 },
  monophonic: false,
};

const PRESETS: Record<InstrumentType, InstrumentPreset> = {
  [InstrumentType.SYNTH]: TONE_SYNTH,
  // The old engine's "piano" was the same plain synth; kept identical so the setting sounds as before.
  [InstrumentType.PIANO]: TONE_SYNTH,
  [InstrumentType.FM]: {
    wave: 'sine',
    envelope: { attack: 0.01, decay: 0.01, sustain: 1, release: 0.5 },
    monophonic: false,
    fm: { harmonicity: 3, modulationIndex: 10, modulatorWave: 'square', rampUp: 0.5 },
  },
  [InstrumentType.MONO]: {
    wave: 'sawtooth',
    envelope: { attack: 0.005, decay: 0.1, sustain: 0.9, release: 1 },
    monophonic: true,
    filter: { baseFrequency: 200, octaves: 3, q: 1, attack: 0.06, decay: 0.2, sustain: 0.5 },
  },
};

/**
 * Peak level of one note before the volume setting. Below 1 so a four-note
 * chord stays clear of clipping, which Tone.js's full-level voices did not.
 */
const VOICE_PEAK = 0.3;
/** Exponential ramps can't reach 0; this is silent in practice. */
const SILENT = 0.0001;
/** How fast a monophonic instrument cuts off the previous note. */
const MONO_CUTOFF = 0.01;
/** Extra time after the release before the oscillators stop, so the tail isn't clipped. */
const STOP_PADDING = 0.05;
/**
 * How long initialize() waits for a suspended context to start. A browser
 * won't start audio outside a tap, and its resume() then never settles; the
 * game carries on rather than waiting forever (see `unlock()`).
 */
const RESUME_TIMEOUT_MS = 1000;

interface Voice {
  sources: OscillatorLike[];
  nodes: NodeLike[];
  amp: GainLike;
  startedAt: number;
  envelope: Envelope;
  /** When the release begins; the voice is fading out after this. */
  releaseAt: number;
  stopAt: number;
}

/**
 * Converts a duration in Tone.js notation to seconds, at Tone.js's default of
 * 120 beats per minute in 4/4: `'1n'` (whole note) is 2 s, `'4n'` 0.5 s.
 * A number is already seconds.
 */
export function durationToSeconds(duration: string | number): number {
  if (typeof duration === 'number') return duration;
  const match = /^(\d+)n$/.exec(duration);
  if (!match || Number(match[1]) === 0) {
    throw new Error(`Unsupported note duration "${duration}"; use '1n', '2n', '4n', '8n' or seconds`);
  }
  return 2 / Number(match[1]);
}

/** Equal temperament, A4 = 440 Hz. */
export function noteToFrequency({ note, octave }: NoteWithOctave): number {
  const midi = (octave + 1) * 12 + ALL_NOTES.indexOf(note);
  return 440 * 2 ** ((midi - 69) / 12);
}

/** The envelope's level `elapsed` seconds after the note started, before its release. */
function levelAt(envelope: Envelope, elapsed: number): number {
  const { attack, decay, sustain } = envelope;
  const sustainLevel = Math.max(VOICE_PEAK * sustain, SILENT);
  if (elapsed < attack) return Math.max(VOICE_PEAK * (elapsed / attack), SILENT);
  if (elapsed < attack + decay) {
    // Matches exponentialRampToValueAtTime from the peak down to the sustain level.
    return VOICE_PEAK * (sustainLevel / VOICE_PEAK) ** ((elapsed - attack) / decay);
  }
  return sustainLevel;
}

export class Synth {
  private context: AudioContextLike | null = null;
  private master: GainLike | null = null;
  private instrument: InstrumentType = InstrumentType.SYNTH;
  private volume = 75;
  private voices: Voice[] = [];
  private readonly createContext: () => AudioContextLike;

  /**
   * @param createContext - makes the audio context on first `initialize()`
   *   or `unlock()`. Browsers only allow audio to start from a tap or click,
   *   so the context is not made any earlier than that.
   */
  constructor(createContext: () => AudioContextLike) {
    this.createContext = createContext;
  }

  async initialize(): Promise<void> {
    const context = this.ensureContext();
    if (context.state === 'suspended') {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const gaveUp = new Promise((done) => {
        timer = setTimeout(done, RESUME_TIMEOUT_MS);
      });
      await Promise.race([context.resume().catch(() => undefined), gaveUp]);
      clearTimeout(timer);
    }
  }

  /**
   * Makes the audio context and asks it to start, without waiting. Browsers
   * only allow audio to start inside a tap, click or key press, so on the web
   * this is called from those events directly; by the time the game calls
   * `initialize()` the context is already running.
   */
  unlock(): void {
    const context = this.ensureContext();
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
  }

  /** True once the audio context exists and is producing sound. */
  get isRunning(): boolean {
    return this.context?.state === 'running';
  }

  setInstrument(instrument: InstrumentType): void {
    this.instrument = instrument;
  }

  /** 0–100. */
  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(100, volume));
    this.applyVolume();
  }

  playNote(note: NoteWithOctave, duration: string | number = '4n'): void {
    this.playAt([note], this.now(), durationToSeconds(duration));
  }

  playChord(chord: Chord, duration: string | number = '2n'): void {
    if (!chord.notes || chord.notes.length === 0) {
      throw new Error('Chord must contain at least one note');
    }
    this.assertPolyphonic(chord.notes.length);
    this.playAt(chord.notes, this.now(), durationToSeconds(duration));
  }

  playNotes(notes: NoteWithOctave[], duration: string | number = '2n'): void {
    if (!notes || notes.length === 0) {
      throw new Error('Notes array must contain at least one note');
    }
    this.assertPolyphonic(notes.length);
    this.playAt(notes, this.now(), durationToSeconds(duration));
  }

  /**
   * Plays the chord's notes one after another, in the order given (the Chord
   * type keeps them sorted low to high). Timed on the audio clock, so the
   * spacing stays even when the screen is busy.
   */
  playChordArpeggio(chord: Chord, noteDuration: number, delayBetweenNotes: number): void {
    if (!chord.notes || chord.notes.length === 0) {
      throw new Error('Chord must contain at least one note');
    }
    if (noteDuration <= 0) throw new Error('noteDuration must be a positive number');
    if (delayBetweenNotes <= 0) throw new Error('delayBetweenNotes must be a positive number');

    const start = this.now();
    chord.notes.forEach((note, index) => {
      this.playAt([note], start + index * delayBetweenNotes, noteDuration);
    });
  }

  /** Fades out every sounding note over its instrument's release time. */
  releaseAllNotes(): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    for (const voice of this.voices) this.releaseVoice(voice, now, voice.envelope.release);
  }

  private ensureContext(): AudioContextLike {
    if (!this.context) {
      this.context = this.createContext();
      this.master = this.context.createGain();
      this.master.connect(this.context.destination);
      this.applyVolume();
    }
    return this.context;
  }

  private now(): number {
    if (!this.context) {
      throw new Error('Synth not initialized. Call initialize() first.');
    }
    return this.context.currentTime;
  }

  private assertPolyphonic(noteCount: number): void {
    if (PRESETS[this.instrument].monophonic && noteCount > 1) {
      throw new Error('MONO instrument cannot play multiple notes simultaneously. Switch to SYNTH, PIANO or FM to play chords.');
    }
  }

  private applyVolume(): void {
    if (!this.context || !this.master) return;
    this.master.gain.setValueAtTime(this.volume / 100, this.context.currentTime);
  }

  private playAt(notes: NoteWithOctave[], start: number, seconds: number): void {
    const preset = PRESETS[this.instrument];
    this.dropFinishedVoices();
    if (preset.monophonic) {
      for (const voice of this.voices) this.releaseVoice(voice, start, MONO_CUTOFF);
    }
    for (const note of notes) {
      this.voices.push(this.startVoice(preset, noteToFrequency(note), start, seconds));
    }
  }

  private startVoice(preset: InstrumentPreset, frequency: number, start: number, seconds: number): Voice {
    const ctx = this.context!;
    const { envelope } = preset;
    const releaseAt = start + seconds;
    const stopAt = releaseAt + envelope.release + STOP_PADDING;

    const osc = ctx.createOscillator();
    osc.type = preset.wave;
    osc.frequency.setValueAtTime(frequency, start);

    const amp = ctx.createGain();
    this.scheduleEnvelope(amp, envelope, start, releaseAt);

    const sources: OscillatorLike[] = [osc];
    const nodes: NodeLike[] = [osc, amp];

    if (preset.filter) {
      const { baseFrequency, octaves, q, attack, decay, sustain } = preset.filter;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(q, start);
      filter.frequency.setValueAtTime(baseFrequency, start);
      filter.frequency.exponentialRampToValueAtTime(baseFrequency * 2 ** octaves, start + attack);
      filter.frequency.exponentialRampToValueAtTime(baseFrequency * 2 ** (octaves * sustain), start + attack + decay);
      osc.connect(filter);
      filter.connect(amp);
      nodes.push(filter);
    } else {
      osc.connect(amp);
    }

    if (preset.fm) {
      const { harmonicity, modulationIndex, modulatorWave, rampUp } = preset.fm;
      const modulator = ctx.createOscillator();
      modulator.type = modulatorWave;
      modulator.frequency.setValueAtTime(frequency * harmonicity, start);
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, start);
      depth.gain.linearRampToValueAtTime(frequency * modulationIndex, start + rampUp);
      modulator.connect(depth);
      depth.connect(osc.frequency);
      modulator.start(start);
      modulator.stop(stopAt);
      sources.push(modulator);
      nodes.push(modulator, depth);
    }

    amp.connect(this.master!);
    osc.start(start);
    osc.stop(stopAt);

    return { sources, nodes, amp, startedAt: start, envelope, releaseAt, stopAt };
  }

  /**
   * Attack (linear), decay (exponential, to the sustain level), then release
   * (exponential, to silence). A note shorter than attack + decay starts its
   * release from wherever the envelope had reached, as Tone.js does.
   */
  private scheduleEnvelope(amp: GainLike, envelope: Envelope, start: number, releaseAt: number): void {
    const { attack, decay, release } = envelope;
    const gain = amp.gain;
    const attackEnd = start + attack;
    const decayEnd = attackEnd + decay;
    const levelAtRelease = levelAt(envelope, releaseAt - start);

    gain.setValueAtTime(0, start);
    if (releaseAt >= decayEnd) {
      gain.linearRampToValueAtTime(VOICE_PEAK, attackEnd);
      gain.exponentialRampToValueAtTime(levelAtRelease, decayEnd);
      gain.setValueAtTime(levelAtRelease, releaseAt);
    } else if (releaseAt >= attackEnd) {
      gain.linearRampToValueAtTime(VOICE_PEAK, attackEnd);
      gain.exponentialRampToValueAtTime(levelAtRelease, releaseAt);
    } else {
      gain.linearRampToValueAtTime(levelAtRelease, releaseAt);
    }
    gain.exponentialRampToValueAtTime(SILENT, releaseAt + release);
  }

  /** Starts a voice's release early, at `time`, unless it is already releasing by then. */
  private releaseVoice(voice: Voice, time: number, release: number): void {
    if (time >= voice.releaseAt) return;
    const gain = voice.amp.gain;
    gain.cancelScheduledValues(time);
    gain.setValueAtTime(levelAt(voice.envelope, time - voice.startedAt), time);
    gain.exponentialRampToValueAtTime(SILENT, time + release);
    voice.releaseAt = time;
    voice.stopAt = time + release + STOP_PADDING;
    for (const source of voice.sources) source.stop(voice.stopAt);
  }

  private dropFinishedVoices(): void {
    const now = this.context!.currentTime;
    this.voices = this.voices.filter((voice) => {
      if (voice.stopAt > now) return true;
      for (const node of voice.nodes) node.disconnect();
      return false;
    });
  }
}
