import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { synth } from '../audio/nativeSynth';
import { InstrumentType, type Chord, type NoteWithOctave } from '../types/music';

/**
 * A sound check for the phone build while the practice screens are ported:
 * it plays notes and chords through the new synth, so a development build can
 * confirm audio works on the device before anything else depends on it.
 */

const C4: NoteWithOctave = { note: 'C', octave: 4 };
const C_MAJOR = {
  name: 'C Major',
  notes: [C4, { note: 'E', octave: 4 }, { note: 'G', octave: 4 }],
} as Chord;

const INSTRUMENTS: { value: InstrumentType; label: string }[] = [
  { value: InstrumentType.SYNTH, label: 'Synth' },
  { value: InstrumentType.FM, label: 'FM' },
  { value: InstrumentType.MONO, label: 'Mono' },
];

export default function SoundCheckScreen() {
  const [instrument, setInstrument] = useState<InstrumentType>(InstrumentType.SYNTH);
  const [volume, setVolume] = useState(75);
  const [error, setError] = useState<string | null>(null);

  const play = async (action: () => void) => {
    setError(null);
    try {
      await synth.initialize();
      action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const chooseInstrument = (value: InstrumentType) => {
    setInstrument(value);
    synth.setInstrument(value);
  };

  const changeVolume = (delta: number) => {
    const next = Math.max(0, Math.min(100, volume + delta));
    setVolume(next);
    synth.setVolume(next);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Ear Trainer</Text>
        <Text style={styles.subtitle}>Sound check: the practice screens are on their way.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Instrument</Text>
          <View style={styles.row}>
            {INSTRUMENTS.map(({ value, label }) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: instrument === value }}
                onPress={() => chooseInstrument(value)}
                style={[styles.segment, instrument === value && styles.segmentSelected]}
              >
                <Text style={[styles.segmentText, instrument === value && styles.segmentTextSelected]}>{label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Volume: {volume}</Text>
          <View style={styles.row}>
            <ActionButton label="Quieter" onPress={() => changeVolume(-25)} />
            <ActionButton label="Louder" onPress={() => changeVolume(25)} />
          </View>

          <Text style={styles.label}>Play</Text>
          <ActionButton label="Middle C" onPress={() => play(() => synth.playNote(C4, '2n'))} />
          <ActionButton label="C major chord" onPress={() => play(() => synth.playChord(C_MAJOR, '2n'))} />
          <ActionButton label="C major, one note at a time" onPress={() => play(() => synth.playChordArpeggio(C_MAJOR, 0.5, 0.3))} />
          <ActionButton label="Stop" onPress={() => synth.releaseAllNotes()} />

          {error && <Text style={styles.error}>{error}</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#667eea' },
  content: { padding: 16, gap: 16 },
  title: { fontSize: 32, fontWeight: '700', color: 'white', textAlign: 'center', marginTop: 8 },
  subtitle: { fontSize: 16, color: 'white', opacity: 0.9, textAlign: 'center' },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, gap: 12 },
  label: { fontSize: 14, fontWeight: '600', color: '#555', marginTop: 4 },
  row: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: { backgroundColor: '#667eea' },
  segmentText: { fontSize: 16, fontWeight: '600', color: '#667eea' },
  segmentTextSelected: { color: 'white' },
  button: {
    flexGrow: 1,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: '#764ba2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonPressed: { opacity: 0.7 },
  buttonText: { fontSize: 16, fontWeight: '600', color: 'white' },
  error: { fontSize: 14, color: '#c62828' },
});
