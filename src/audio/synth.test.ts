import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Synth, durationToSeconds, noteToFrequency } from './synth';
import { InstrumentType, type Chord, type NoteWithOctave } from '../types/music';
import type { AudioContextLike } from './webAudioTypes';

/**
 * A stand-in audio context that records what the synth schedules, so the
 * tests can check timings and levels without any sound hardware.
 */
type Call = [method: string, value: number, time: number];

class FakeParam {
  value = 0;
  calls: Call[] = [];
  setValueAtTime(value: number, time: number) { this.calls.push(['set', value, time]); }
  linearRampToValueAtTime(value: number, time: number) { this.calls.push(['linear', value, time]); }
  exponentialRampToValueAtTime(value: number, time: number) { this.calls.push(['exp', value, time]); }
  cancelScheduledValues(time: number) { this.calls.push(['cancel', 0, time]); }
}

class FakeNode {
  connections: unknown[] = [];
  disconnected = false;
  connect(destination: unknown) { this.connections.push(destination); }
  disconnect() { this.disconnected = true; }
}

class FakeOscillator extends FakeNode {
  type = 'sine';
  frequency = new FakeParam();
  startedAt: number | null = null;
  stops: number[] = [];
  start(when = 0) { this.startedAt = when; }
  stop(when = 0) { this.stops.push(when); }
}

class FakeGain extends FakeNode {
  gain = new FakeParam();
}

class FakeFilter extends FakeNode {
  type = 'lowpass';
  frequency = new FakeParam();
  Q = new FakeParam();
}

class FakeContext implements AudioContextLike {
  currentTime = 10;
  state = 'suspended';
  destination = new FakeNode();
  oscillators: FakeOscillator[] = [];
  gains: FakeGain[] = [];
  filters: FakeFilter[] = [];
  resumed = 0;
  createOscillator() { const o = new FakeOscillator(); this.oscillators.push(o); return o; }
  createGain() { const g = new FakeGain(); this.gains.push(g); return g; }
  createBiquadFilter() { const f = new FakeFilter(); this.filters.push(f); return f; }
  async resume() { this.resumed++; this.state = 'running'; }
}

const C4: NoteWithOctave = { note: 'C', octave: 4 };
const E4: NoteWithOctave = { note: 'E', octave: 4 };
const G4: NoteWithOctave = { note: 'G', octave: 4 };
const C_MAJOR = { name: 'C Major', notes: [C4, E4, G4] } as unknown as Chord;

/** The gain node shaping a voice's volume: the one the voice's oscillator chain feeds into the master. */
const voiceAmps = (ctx: FakeContext) => ctx.gains.slice(1);
const master = (ctx: FakeContext) => ctx.gains[0];

describe('noteToFrequency', () => {
  it('tunes A4 to 440 Hz and doubles per octave', () => {
    expect(noteToFrequency({ note: 'A', octave: 4 })).toBeCloseTo(440);
    expect(noteToFrequency({ note: 'A', octave: 5 })).toBeCloseTo(880);
  });

  it('gives middle C its equal-temperament pitch', () => {
    expect(noteToFrequency(C4)).toBeCloseTo(261.63, 2);
  });
});

describe('durationToSeconds', () => {
  it('reads Tone.js note values at 120 bpm', () => {
    expect(durationToSeconds('1n')).toBe(2);
    expect(durationToSeconds('2n')).toBe(1);
    expect(durationToSeconds('4n')).toBe(0.5);
    expect(durationToSeconds('8n')).toBe(0.25);
  });

  it('passes seconds through', () => {
    expect(durationToSeconds(0.3)).toBe(0.3);
  });

  it('rejects notation it does not understand', () => {
    expect(() => durationToSeconds('4t')).toThrow(/Unsupported note duration/);
    expect(() => durationToSeconds('0n')).toThrow(/Unsupported note duration/);
  });
});

describe('Synth', () => {
  let ctx: FakeContext;
  let synth: Synth;

  beforeEach(async () => {
    ctx = new FakeContext();
    synth = new Synth(() => ctx);
  });

  it('refuses to play before initialize()', () => {
    expect(() => synth.playNote(C4)).toThrow(/not initialized/);
  });

  it('makes the context only on initialize(), and resumes it if suspended', async () => {
    let made = 0;
    synth = new Synth(() => { made++; return ctx; });
    expect(made).toBe(0);
    await synth.initialize();
    await synth.initialize();
    expect(made).toBe(1);
    expect(ctx.resumed).toBe(1);
  });

  it('carries on after a second when the browser never lets the context start', async () => {
    vi.useFakeTimers();
    try {
      ctx.resume = () => new Promise(() => {}); // a browser outside a tap: resume() never settles
      const done = vi.fn();
      void synth.initialize().then(done);
      await vi.advanceTimersByTimeAsync(999);
      expect(done).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect(done).toHaveBeenCalled();
      expect(() => synth.playNote(C4)).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });

  it('makes and starts the context synchronously on unlock(), for use inside a tap', () => {
    expect(synth.isRunning).toBe(false);
    synth.unlock();
    // The resume request went out in the same call, not after an await.
    expect(ctx.resumed).toBe(1);
    expect(synth.isRunning).toBe(true);
  });

  describe('once initialized', () => {
    beforeEach(async () => {
      await synth.initialize();
    });

    it('sets the master level from the volume setting', () => {
      expect(master(ctx).gain.calls.at(-1)).toEqual(['set', 0.75, 10]);
      synth.setVolume(50);
      expect(master(ctx).gain.calls.at(-1)).toEqual(['set', 0.5, 10]);
      synth.setVolume(150);
      expect(master(ctx).gain.calls.at(-1)).toEqual(['set', 1, 10]);
    });

    it('plays a note at its pitch, now, with attack, decay, sustain and release', () => {
      synth.playNote(C4, '2n');

      const [osc] = ctx.oscillators;
      expect(osc.type).toBe('triangle');
      expect(osc.frequency.calls[0][1]).toBeCloseTo(261.63, 2);
      expect(osc.startedAt).toBe(10);
      // Released after a half note (1 s), silent after the 1 s release, stopped just after.
      expect(osc.stops).toEqual([10 + 1 + 1 + 0.05]);

      const calls = voiceAmps(ctx)[0].gain.calls;
      expect(calls.map(([m]) => m)).toEqual(['set', 'linear', 'exp', 'set', 'exp']);
      expect(calls[1]).toEqual(['linear', 0.3, 10.005]);
      expect(calls[2][1]).toBeCloseTo(0.09); // sustain: 30% of the peak
      expect(calls[3]).toEqual(['set', calls[2][1], 11]);
      expect(calls[4]).toEqual(['exp', 0.0001, 12]);
    });

    it('starts the release from the envelope level reached when a note is shorter than its attack and decay', () => {
      synth.playNote(C4, 0.05);
      const calls = voiceAmps(ctx)[0].gain.calls;
      expect(calls.map(([m]) => m)).toEqual(['set', 'linear', 'exp', 'exp']);
      expect(calls[2][2]).toBeCloseTo(10.05);
      // Partway down the decay: below the peak, above the sustain level.
      expect(calls[2][1]).toBeLessThan(0.3);
      expect(calls[2][1]).toBeGreaterThan(0.09);
    });

    it('plays every note of a chord at once', () => {
      synth.playChord(C_MAJOR);
      expect(ctx.oscillators.map((o) => o.startedAt)).toEqual([10, 10, 10]);
      expect(ctx.oscillators.map((o) => Math.round(o.frequency.calls[0][1]))).toEqual([262, 330, 392]);
    });

    it('spaces an arpeggio on the audio clock', () => {
      synth.playChordArpeggio(C_MAJOR, 0.5, 0.25);
      expect(ctx.oscillators.map((o) => o.startedAt)).toEqual([10, 10.25, 10.5]);
    });

    it('rejects empty chords and bad arpeggio timings', () => {
      expect(() => synth.playChord({ name: 'x', notes: [] } as unknown as Chord)).toThrow(/at least one note/);
      expect(() => synth.playNotes([])).toThrow(/at least one note/);
      expect(() => synth.playChordArpeggio(C_MAJOR, 0, 0.1)).toThrow(/noteDuration/);
      expect(() => synth.playChordArpeggio(C_MAJOR, 0.1, 0)).toThrow(/delayBetweenNotes/);
    });

    it('fades every sounding note out over its release on releaseAllNotes()', () => {
      synth.playChord(C_MAJOR, '1n');
      ctx.currentTime = 10.5;
      synth.releaseAllNotes();

      for (const amp of voiceAmps(ctx)) {
        expect(amp.gain.calls.slice(-3).map(([m, , t]) => [m, t])).toEqual([
          ['cancel', 10.5], ['set', 10.5], ['exp', 11.5],
        ]);
      }
      for (const osc of ctx.oscillators) expect(osc.stops.at(-1)).toBeCloseTo(11.55);
    });

    it('leaves a note alone on releaseAllNotes() once it is already fading out', () => {
      synth.playNote(C4, '8n');
      ctx.currentTime = 10.5;
      synth.releaseAllNotes();
      expect(voiceAmps(ctx)[0].gain.calls.some(([m]) => m === 'cancel')).toBe(false);
    });

    it('builds the FM instrument from a carrier and a modulator', () => {
      synth.setInstrument(InstrumentType.FM);
      synth.playNote({ note: 'A', octave: 4 });
      const [carrier, modulator] = ctx.oscillators;
      expect(carrier.type).toBe('sine');
      expect(modulator.type).toBe('square');
      expect(modulator.frequency.calls[0][1]).toBeCloseTo(1320);
      // The modulator's depth feeds the carrier's pitch.
      const depth = ctx.gains.find((g) => g.connections.includes(carrier.frequency))!;
      expect(depth.gain.calls.at(-1)).toEqual(['linear', 4400, 10.5]);
    });

    describe('MONO', () => {
      beforeEach(() => synth.setInstrument(InstrumentType.MONO));

      it('cuts off the previous note when a new one starts', () => {
        synth.playNote(C4, '1n');
        ctx.currentTime = 10.4;
        synth.playNote(E4, '1n');

        const [first, second] = ctx.oscillators;
        expect(first.stops.at(-1)).toBeCloseTo(10.4 + 0.01 + 0.05);
        expect(second.startedAt).toBe(10.4);
      });

      it('runs the note through a low-pass filter that opens and settles', () => {
        synth.playNote(C4);
        const [filter] = ctx.filters;
        expect(filter.frequency.calls.map(([, v]) => Math.round(v))).toEqual([200, 1600, 566]);
      });

      it('refuses chords', () => {
        expect(() => synth.playChord(C_MAJOR)).toThrow(/MONO/);
        expect(() => synth.playNotes([C4, E4])).toThrow(/MONO/);
      });
    });

    it('disconnects finished notes when the next note plays', () => {
      synth.playNote(C4, '8n');
      ctx.currentTime = 20;
      synth.playNote(E4, '8n');
      expect(ctx.oscillators[0].disconnected).toBe(true);
      expect(ctx.oscillators[1].disconnected).toBe(false);
    });
  });
});
