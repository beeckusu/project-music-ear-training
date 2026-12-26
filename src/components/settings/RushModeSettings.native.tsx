/** Phone version of RushModeSettings (picked by React Native's bundler): the target note count. */
import { View } from 'react-native';

import { useSettings } from '../../hooks/useSettings';
import { Choices, ModeInfo, SessionPreview, SettingGroup } from '../../native/settingsControls';

const TARGETS = [
  { value: 10, label: '10 notes - Quick Sprint' },
  { value: 25, label: '25 notes - Standard Race' },
  { value: 50, label: '50 notes - Marathon' },
  { value: 100, label: '100 notes - Ultra Challenge' },
] as const;

export default function RushModeSettings() {
  const { pendingSettings, updateModeSettings } = useSettings();
  const rush = pendingSettings.modes.rush;

  return (
    <View>
      <ModeInfo title="🏃‍♂️ Rush Mode">
        Race against time to hit your target note count as quickly as possible. Your speed and accuracy will be recorded!
      </ModeInfo>

      <SettingGroup label="Target Notes" description="How many correct notes you need to hit to complete the challenge">
        <Choices
          accessibilityLabel="Target notes"
          value={rush.targetNotes}
          onChange={(targetNotes) => updateModeSettings({ rush: { ...rush, targetNotes } })}
          options={TARGETS}
        />
      </SettingGroup>

      <SessionPreview
        rows={[
          ['Target:', `${rush.targetNotes} correct notes`],
          ['Win Condition:', 'Hit target as fast as possible'],
          ['Tracked Stats:', 'Completion time, accuracy, longest streak'],
        ]}
      />
    </View>
  );
}
