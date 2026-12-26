/**
 * Phone version of NoteRangeSettings (picked by React Native's bundler): the
 * octave range, key type, excluded notes and note-label switch, writing to the
 * same pending settings as the web tab.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSettings } from '../../hooks/useSettings';
import { Choices, ResetButton, SettingGroup, ToggleRow } from '../../native/settingsControls';
import { MIN_TAP } from '../../native/theme';
import { ALL_NOTES, type KeyType, type Note, type Octave } from '../../types/music';
import { getPlayableNotes } from '../../utils/noteSelection';

const OCTAVES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

const KEY_TYPES = [
  { value: 'all', label: 'All Keys' },
  { value: 'white', label: 'White Keys Only' },
  { value: 'black', label: 'Black Keys Only' },
] as const satisfies readonly { value: KeyType; label: string }[];

export default function NoteRangeSettings() {
  const { pendingSettings, updateNoteFilter, updateShowNoteLabels } = useSettings();
  const { noteFilter, showNoteLabels } = pendingSettings;
  const { min: minOctave, max: maxOctave } = noteFilter.octaveRange;
  const { keyType, allowedNotes } = noteFilter;
  const excludedNotes = allowedNotes ? ALL_NOTES.filter((note) => !allowedNotes.includes(note)) : [];

  const setOctaves = (min: Octave, max: Octave) => updateNoteFilter({ octaveRange: { min, max } });

  // Changing the key type clears the excluded notes, as on the web.
  const setKeyType = (next: KeyType) => updateNoteFilter({ keyType: next, allowedNotes: undefined });

  const toggleExcluded = (note: Note) => {
    const nextExcluded = excludedNotes.includes(note)
      ? excludedNotes.filter((n) => n !== note)
      : [...excludedNotes, note];
    updateNoteFilter({
      allowedNotes: nextExcluded.length === 0 ? undefined : ALL_NOTES.filter((n) => !nextExcluded.includes(n)),
    });
  };

  const resetToDefaults = () =>
    updateNoteFilter({ octaveRange: { min: 4, max: 4 }, keyType: 'all', allowedNotes: undefined });

  return (
    <View>
      <SettingGroup
        label="Octave Range"
        badge={minOctave === maxOctave ? `Octave ${minOctave}` : `Octaves ${minOctave}-${maxOctave}`}
      >
        <Text style={styles.boundLabel}>Min:</Text>
        <Choices
          compact
          accessibilityLabel="Lowest octave"
          value={minOctave}
          onChange={(octave) => setOctaves(octave, maxOctave)}
          options={OCTAVES.map((octave) => ({ value: octave, label: String(octave), disabled: octave > maxOctave }))}
        />
        <Text style={[styles.boundLabel, styles.boundLabelSpaced]}>Max:</Text>
        <Choices
          compact
          accessibilityLabel="Highest octave"
          value={maxOctave}
          onChange={(octave) => setOctaves(minOctave, octave)}
          options={OCTAVES.map((octave) => ({ value: octave, label: String(octave), disabled: octave < minOctave }))}
        />
      </SettingGroup>

      <SettingGroup label="Key Type">
        <Choices accessibilityLabel="Key type" value={keyType} onChange={setKeyType} options={KEY_TYPES} />
      </SettingGroup>

      <SettingGroup label="Exclude Specific Notes" badge={`${getPlayableNotes(noteFilter).length} notes available`}>
        <View style={styles.noteGrid}>
          {ALL_NOTES.map((note) => {
            const isBlack = note.includes('#');
            const excluded = excludedNotes.includes(note);
            const disabled = (keyType === 'white' && isBlack) || (keyType === 'black' && !isBlack);
            return (
              <Pressable
                key={note}
                accessibilityRole="checkbox"
                accessibilityLabel={`Exclude ${note}`}
                accessibilityState={{ checked: excluded, disabled }}
                disabled={disabled}
                onPress={() => toggleExcluded(note)}
                style={[
                  styles.note,
                  isBlack ? styles.blackNote : styles.whiteNote,
                  excluded && (isBlack ? styles.blackNoteExcluded : styles.whiteNoteExcluded),
                  disabled && styles.noteDisabled,
                ]}
              >
                <Text style={[styles.noteText, isBlack ? styles.blackNoteText : styles.whiteNoteText, excluded && (isBlack ? styles.blackNoteTextExcluded : styles.whiteNoteTextExcluded)]}>
                  {note}
                </Text>
                {excluded && <Text style={styles.excludeMark}>✕</Text>}
              </Pressable>
            );
          })}
        </View>
      </SettingGroup>

      <SettingGroup label="Show Note Labels on Piano" description="Display note names directly on the piano keys to help with learning.">
        <ToggleRow label="Note labels" value={showNoteLabels} onChange={updateShowNoteLabels} />
      </SettingGroup>

      <ResetButton onPress={resetToDefaults} />
    </View>
  );
}

// Settings.css .note-checkbox-modern
const styles = StyleSheet.create({
  boundLabel: { fontSize: 13, color: '#555', fontWeight: '600', marginBottom: 6 },
  boundLabelSpaced: { marginTop: 12 },
  noteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: {
    width: '22%',
    minHeight: MIN_TAP,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 2,
  },
  whiteNote: { backgroundImage: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)', borderColor: '#dee2e6' },
  whiteNoteExcluded: { backgroundImage: 'linear-gradient(145deg, #ffe6e6 0%, #ffcccc 100%)', borderColor: '#dc3545' },
  blackNote: { backgroundImage: 'linear-gradient(145deg, #2c3e50 0%, #34495e 100%)', borderColor: '#495057' },
  blackNoteExcluded: { backgroundImage: 'linear-gradient(145deg, #8b1e1e 0%, #a52a2a 100%)', borderColor: '#dc3545' },
  noteDisabled: { opacity: 0.4 },
  noteText: { fontSize: 15, fontWeight: '600' },
  whiteNoteText: { color: '#2c3e50' },
  whiteNoteTextExcluded: { color: '#721c24' },
  blackNoteText: { color: '#ecf0f1' },
  blackNoteTextExcluded: { color: '#ffe6e6' },
  excludeMark: { position: 'absolute', top: 2, right: 6, fontSize: 11, color: '#dc3545', fontWeight: '700' },
});
