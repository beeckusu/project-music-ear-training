/**
 * Phone version of TimingSettings (picked by React Native's bundler): response
 * time limit, auto-advance speed and note duration.
 */
import { View } from 'react-native';

import { useSettings } from '../../hooks/useSettings';
import { Choices, ResetButton, SettingGroup, Slider, ToggleRow } from '../../native/settingsControls';
import { DEFAULT_TIMING_SETTINGS, type NoteDuration } from '../../types/music';

const NOTE_DURATIONS = [
  { value: '8n', label: 'Eighth Note (♪)' },
  { value: '4n', label: 'Quarter Note (♩)' },
  { value: '2n', label: 'Half Note (♪)' },
  { value: '1n', label: 'Whole Note (○)' },
] as const satisfies readonly { value: NoteDuration; label: string }[];

/** What the time-limit slider shows if the default itself is unlimited. */
const FALLBACK_TIME_LIMIT = 3;

export default function TimingSettings() {
  const { pendingSettings, updateTimingSettings } = useSettings();
  const { responseTimeLimit, autoAdvanceSpeed, noteDuration } = pendingSettings.timing;
  const unlimited = responseTimeLimit === null;
  const timeLimit = responseTimeLimit ?? DEFAULT_TIMING_SETTINGS.responseTimeLimit ?? FALLBACK_TIME_LIMIT;

  const setUnlimited = (on: boolean) =>
    updateTimingSettings({ responseTimeLimit: on ? null : DEFAULT_TIMING_SETTINGS.responseTimeLimit });

  const resetToDefaults = () =>
    updateTimingSettings({
      responseTimeLimit: DEFAULT_TIMING_SETTINGS.responseTimeLimit,
      autoAdvanceSpeed: DEFAULT_TIMING_SETTINGS.autoAdvanceSpeed,
      noteDuration: DEFAULT_TIMING_SETTINGS.noteDuration,
    });

  return (
    <View>
      <SettingGroup label="Response Time Limit" badge={unlimited ? 'Unlimited' : `${timeLimit}s`}>
        <ToggleRow label="Unlimited Time" value={unlimited} onChange={setUnlimited} />
        {!unlimited && (
          <Slider
            accessibilityLabel="Response time limit"
            valueText={`${timeLimit} seconds`}
            value={timeLimit}
            min={1}
            max={30}
            step={1}
            onChange={(seconds) => updateTimingSettings({ responseTimeLimit: seconds })}
            minLabel="1s"
            maxLabel="30s"
          />
        )}
      </SettingGroup>

      <SettingGroup
        label="Auto-advance Speed"
        badge={`${autoAdvanceSpeed}s`}
        description="Time between correct answer and next note (or remaining time, whichever is shorter)"
      >
        <Slider
          accessibilityLabel="Auto-advance speed"
          valueText={`${autoAdvanceSpeed} seconds`}
          value={autoAdvanceSpeed}
          min={0.5}
          max={5}
          step={0.1}
          onChange={(seconds) => updateTimingSettings({ autoAdvanceSpeed: seconds })}
          minLabel="0.5s"
          maxLabel="5.0s"
        />
      </SettingGroup>

      <SettingGroup label="Note Duration" description="How long each note plays when generated">
        <Choices
          accessibilityLabel="Note duration"
          value={noteDuration}
          onChange={(duration) => updateTimingSettings({ noteDuration: duration })}
          options={NOTE_DURATIONS}
        />
      </SettingGroup>

      <ResetButton onPress={resetToDefaults} />
    </View>
  );
}
