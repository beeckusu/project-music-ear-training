/**
 * The touch piano for the phone build. React Native's bundler picks this file
 * over PianoKeyboard.tsx, so the game code and mode screens that render
 * `<PianoKeyboard>` get this one on the phone. Props and behaviour match the
 * web keyboard; the layout differs.
 *
 * Keys stretch to fill the width. When that would make them narrower than a
 * fingertip (two octaves on a small phone), they keep a minimum width and the
 * keyboard scrolls sideways instead.
 */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { useSettings } from '../hooks/useSettings';
import { colors, MIN_TAP } from '../native/theme';
import type { Note, NoteHighlight, NoteHighlightType, NoteWithOctave, Octave } from '../types/music';
import { audioEngine } from '../utils/audioEngine';

interface PianoKeyboardProps {
  onNoteClick?: (noteWithOctave: NoteWithOctave) => void;
  highlights?: NoteHighlight[];
  octave?: number;
  numOctaves?: 1 | 2;
  disabled?: boolean;
  /** Don't replay a note that is still sounding (ear training). */
  preventNoteRestart?: boolean;
  /** Stop every sounding note before playing a new one (ear training). */
  monoMode?: boolean;
  /** 'single' reports each tap; 'multi' toggles keys in and out of a selection. */
  selectionMode?: 'single' | 'multi';
  onNotesSelected?: (notes: NoteWithOctave[]) => void;
  /** Controlled selection for 'multi', as note keys like "C-4". */
  selectedNotes?: Set<string>;
}

const WHITE_NOTES: Note[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
/** Each black key, and the white key it sits after (0 = C). */
const BLACK_NOTES: { note: Note; afterWhite: number }[] = [
  { note: 'C#', afterWhite: 0 },
  { note: 'D#', afterWhite: 1 },
  { note: 'F#', afterWhite: 3 },
  { note: 'G#', afterWhite: 4 },
  { note: 'A#', afterWhite: 5 },
];

const MIN_WHITE_KEY_WIDTH = MIN_TAP;
const WHITE_KEY_HEIGHT = 180;
const BLACK_KEY_HEIGHT = 110;
const BLACK_KEY_WIDTH_RATIO = 0.6;

/** Key colours per highlight, from PianoKeyboard.css. `null` keeps the key's own colour. */
const HIGHLIGHT_COLORS: Record<NoteHighlightType, { white: string; black: string; label: string } | null> = {
  default: null,
  custom: null,
  selected: { white: '#d3d3d3', black: '#606060', label: '#333' },
  success: { white: colors.success, black: colors.success, label: 'white' },
  error: { white: colors.danger, black: colors.danger, label: 'white' },
  dimmed: { white: colors.warning, black: '#ffa000', label: '#333' },
  highlighted: { white: colors.picked, black: '#FF9800', label: 'white' },
  'midi-active': { white: '#00bcd4', black: '#00acc1', label: 'white' },
  held: { white: '#4dd0e1', black: '#00bcd4', label: '#333' },
};

const NOTE_DURATION_MS = { '8n': 250, '4n': 500, '2n': 1000, '1n': 2000 } as const;

const noteKey = (n: NoteWithOctave) => `${n.note}-${n.octave}`;

const parseNoteKey = (key: string): NoteWithOctave => {
  const [note, octave] = key.split('-');
  return { note: note as Note, octave: parseInt(octave, 10) as Octave };
};

export default function PianoKeyboard({
  onNoteClick,
  highlights,
  octave = 4,
  numOctaves = 1,
  disabled = false,
  preventNoteRestart = false,
  monoMode = false,
  selectionMode = 'single',
  onNotesSelected,
  selectedNotes: controlledSelectedNotes,
}: PianoKeyboardProps) {
  const { settings } = useSettings();
  const { noteDuration } = settings.timing;
  const { showNoteLabels } = settings;

  const [availableWidth, setAvailableWidth] = React.useState(0);
  const [internalSelectedNotes, setInternalSelectedNotes] = React.useState<Set<string>>(new Set());
  const selectedNotes = controlledSelectedNotes ?? internalSelectedNotes;
  const lastPlayedRef = React.useRef<{ key: string; endTime: number } | null>(null);

  // Octaves of C–B, plus the top C.
  const whiteKeys: NoteWithOctave[] = [];
  for (let i = 0; i < numOctaves; i++) {
    for (const note of WHITE_NOTES) whiteKeys.push({ note, octave: (octave + i) as Octave });
  }
  whiteKeys.push({ note: 'C', octave: (octave + numOctaves) as Octave });

  const blackKeys: { key: NoteWithOctave; whiteIndex: number }[] = [];
  for (let i = 0; i < numOctaves; i++) {
    for (const { note, afterWhite } of BLACK_NOTES) {
      blackKeys.push({ key: { note, octave: (octave + i) as Octave }, whiteIndex: i * 7 + afterWhite + 1 });
    }
  }

  const fitWidth = availableWidth / whiteKeys.length;
  const whiteWidth = Math.max(MIN_WHITE_KEY_WIDTH, fitWidth);
  const scrolls = availableWidth > 0 && fitWidth < MIN_WHITE_KEY_WIDTH;
  const blackWidth = whiteWidth * BLACK_KEY_WIDTH_RATIO;

  const highlightMap = React.useMemo(() => {
    const map = new Map<string, NoteHighlight>();
    for (const h of highlights ?? []) map.set(noteKey(h.note), h);
    return map;
  }, [highlights]);

  const highlightFor = (note: NoteWithOctave): NoteHighlightType | null => {
    const key = noteKey(note);
    const highlight = highlightMap.get(key);
    if (highlight) return highlight.type;
    if (selectionMode === 'multi' && selectedNotes.has(key)) return 'selected';
    return null;
  };

  const playNote = async (note: NoteWithOctave) => {
    const key = noteKey(note);
    const now = Date.now();
    const last = lastPlayedRef.current;
    if (preventNoteRestart && last && last.key === key && now < last.endTime) return;
    try {
      await audioEngine.initialize();
      if (monoMode) audioEngine.releaseAllNotes();
      audioEngine.playNote(note, noteDuration);
      lastPlayedRef.current = { key, endTime: now + NOTE_DURATION_MS[noteDuration] };
    } catch (error) {
      console.warn('Failed to play note:', error);
    }
  };

  const handlePress = (note: NoteWithOctave) => {
    if (disabled) return;
    void playNote(note);

    if (selectionMode === 'multi') {
      const next = new Set(selectedNotes);
      const key = noteKey(note);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      if (!controlledSelectedNotes) setInternalSelectedNotes(next);
      onNotesSelected?.(Array.from(next).map(parseNoteKey));
      return;
    }
    onNoteClick?.(note);
  };

  const onLayout = (e: LayoutChangeEvent) => setAvailableWidth(e.nativeEvent.layout.width);

  const keyboard = (
    <View style={{ width: whiteWidth * whiteKeys.length, height: WHITE_KEY_HEIGHT }}>
      <View style={styles.whiteRow}>
        {whiteKeys.map((note) => {
          const highlight = highlightFor(note);
          const palette = highlight ? HIGHLIGHT_COLORS[highlight] : null;
          return (
            <Pressable
              key={noteKey(note)}
              accessibilityRole="button"
              accessibilityLabel={`${note.note}${note.octave}`}
              accessibilityState={{ disabled, selected: highlight !== null }}
              disabled={disabled}
              onPressIn={() => handlePress(note)}
              style={({ pressed }) => [
                styles.whiteKey,
                { width: whiteWidth },
                pressed && { backgroundColor: colors.whiteKeyPressed },
                palette && { backgroundColor: palette.white },
              ]}
            >
              {showNoteLabels && (
                <Text style={[styles.whiteLabel, palette && { color: palette.label }]}>{note.note}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {blackKeys.map(({ key: note, whiteIndex }) => {
        const highlight = highlightFor(note);
        const palette = highlight ? HIGHLIGHT_COLORS[highlight] : null;
        return (
          <Pressable
            key={noteKey(note)}
            accessibilityRole="button"
            accessibilityLabel={`${note.note}${note.octave}`}
            accessibilityState={{ disabled, selected: highlight !== null }}
            disabled={disabled}
            onPressIn={() => handlePress(note)}
            style={({ pressed }) => [
              styles.blackKey,
              { width: blackWidth, left: whiteIndex * whiteWidth - blackWidth / 2 },
              pressed && { backgroundColor: colors.blackKeyPressed },
              palette && { backgroundColor: palette.black },
            ]}
          >
            {showNoteLabels && (
              <Text style={[styles.blackLabel, palette && { color: palette.label }]}>{note.note}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View onLayout={onLayout} style={[styles.container, disabled && styles.disabled]}>
      {availableWidth === 0 ? null : scrolls ? (
        <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.scrollContent}>
          {keyboard}
        </ScrollView>
      ) : (
        keyboard
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', minHeight: WHITE_KEY_HEIGHT, alignItems: 'center' },
  disabled: { opacity: 0.6 },
  scrollContent: { paddingBottom: 8 },
  whiteRow: { flexDirection: 'row', height: WHITE_KEY_HEIGHT },
  whiteKey: {
    height: WHITE_KEY_HEIGHT,
    backgroundColor: colors.whiteKey,
    borderWidth: 2,
    borderColor: colors.blackKey,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 12,
  },
  blackKey: {
    position: 'absolute',
    top: 0,
    height: BLACK_KEY_HEIGHT,
    backgroundColor: colors.blackKey,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    zIndex: 2,
    elevation: 2,
  },
  whiteLabel: { fontSize: 14, fontWeight: '700', color: '#666666' },
  blackLabel: { fontSize: 10, fontWeight: '700', color: '#ccc' },
});
