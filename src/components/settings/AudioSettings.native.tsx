/**
 * Phone version of AudioSettings (picked by React Native's bundler): volume and
 * instrument. MIDI input stays web-only, so the device picker is left out.
 *
 * The web tab also pushes volume and instrument into the audio engine; on the
 * phone NoteIdentification.native.tsx already does that whenever they change.
 */
import { View } from 'react-native';

import { useSettings } from '../../hooks/useSettings';
import { Choices, SettingGroup, Slider } from '../../native/settingsControls';
import { InstrumentType } from '../../types/music';

const INSTRUMENTS = [
  { value: InstrumentType.SYNTH, label: 'Synthesizer' },
  { value: InstrumentType.PIANO, label: 'Piano' },
  { value: InstrumentType.FM, label: 'FM Bell' },
  { value: InstrumentType.MONO, label: 'Analog Synth' },
] as const;

export default function AudioSettings() {
  const { pendingSettings, updateAudioSettings } = useSettings();
  const { volume, instrument } = pendingSettings.audio;

  return (
    <View>
      <SettingGroup label="Volume" badge={`${volume}%`}>
        <Slider
          accessibilityLabel="Volume"
          valueText={`${volume} percent`}
          value={volume}
          min={0}
          max={100}
          step={1}
          onChange={(next) => updateAudioSettings({ volume: next })}
        />
      </SettingGroup>

      <SettingGroup label="Instrument">
        <Choices
          accessibilityLabel="Instrument"
          value={instrument}
          onChange={(next) => updateAudioSettings({ instrument: next })}
          options={INSTRUMENTS}
        />
      </SettingGroup>
    </View>
  );
}
