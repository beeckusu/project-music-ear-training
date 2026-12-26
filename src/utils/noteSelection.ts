import type { Note, Octave, NoteWithOctave, NoteFilter } from '../types/music';
import { isNotePlayable, ALL_NOTES } from '../types/music';

/**
 * Picks random notes for a round. Shared by both audio engines (Tone.js on the
 * web, the Web Audio synth on the phone), which expose these as statics on
 * `AudioEngine`.
 */

export function getRandomNote(octaveMin: Octave = 3, octaveMax: Octave = 5): NoteWithOctave {
  const randomNote = ALL_NOTES[Math.floor(Math.random() * ALL_NOTES.length)] as Note;
  const randomOctave = Math.floor(Math.random() * (octaveMax - octaveMin + 1) + octaveMin) as Octave;
  return { note: randomNote, octave: randomOctave };
}

/** Every note, in every octave of the range, that the filter lets a round pick. */
export function getPlayableNotes(filter: NoteFilter): NoteWithOctave[] {
  const { octaveRange } = filter;
  const playableNotes: NoteWithOctave[] = [];

  for (let octave = octaveRange.min; octave <= octaveRange.max; octave++) {
    for (const note of ALL_NOTES) {
      const noteWithOctave: NoteWithOctave = { note, octave: octave as Octave };
      if (isNotePlayable(noteWithOctave, filter)) {
        playableNotes.push(noteWithOctave);
      }
    }
  }

  return playableNotes;
}

export function getRandomNoteFromFilter(filter: NoteFilter): NoteWithOctave {
  const playableNotes = getPlayableNotes(filter);

  if (playableNotes.length === 0) {
    throw new Error('No playable notes available with current filter settings');
  }

  return playableNotes[Math.floor(Math.random() * playableNotes.length)];
}
