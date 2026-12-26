import { describe, it, expect } from 'vitest';
import { getPlayableNotes, getRandomNoteFromFilter } from './noteSelection';
import type { NoteFilter } from '../types/music';

describe('getPlayableNotes', () => {
  it('lists every note in every octave when nothing is filtered', () => {
    const filter: NoteFilter = { octaveRange: { min: 3, max: 4 }, keyType: 'all' };
    expect(getPlayableNotes(filter)).toHaveLength(24);
  });

  it('applies the key type and the allowed notes together', () => {
    const filter: NoteFilter = { octaveRange: { min: 4, max: 5 }, keyType: 'white', allowedNotes: ['C', 'C#', 'E'] };
    expect(getPlayableNotes(filter)).toEqual([
      { note: 'C', octave: 4 },
      { note: 'E', octave: 4 },
      { note: 'C', octave: 5 },
      { note: 'E', octave: 5 },
    ]);
  });

  it('is empty when the filter excludes everything', () => {
    const filter: NoteFilter = { octaveRange: { min: 4, max: 4 }, keyType: 'black', allowedNotes: ['C'] };
    expect(getPlayableNotes(filter)).toEqual([]);
    expect(() => getRandomNoteFromFilter(filter)).toThrow('No playable notes');
  });
});
