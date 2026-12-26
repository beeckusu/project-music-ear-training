/**
 * Phone version of SandboxModeSettings (picked by React Native's bundler):
 * session length and the optional accuracy, streak and notes targets.
 */
import { View } from 'react-native';

import { useSettings } from '../../hooks/useSettings';
import { Choices, ModeInfo, SessionPreview, SettingGroup, Slider, ToggleRow } from '../../native/settingsControls';
import type { SandboxModeSettings as SandboxSettings } from '../../types/game';

const DURATIONS = [
  { value: 5 / 60, label: '5 seconds' },
  { value: 1, label: '1 minute' },
  { value: 3, label: '3 minutes' },
  { value: 5, label: '5 minutes' },
  { value: 10, label: '10 minutes' },
] as const;

type TargetKey = 'targetAccuracy' | 'targetStreak' | 'targetNotes';

/** Each target's heading, switch label, slider range, value when switched on, and how its value reads. */
const TARGETS: readonly {
  key: TargetKey;
  title: string;
  label: string;
  description: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  format: (value: number) => string;
}[] = [
  {
    key: 'targetAccuracy',
    title: 'Accuracy Target',
    label: 'Enable Accuracy Target',
    description: 'Optional accuracy goal to strive for during practice',
    min: 50,
    max: 100,
    step: 1,
    initial: 80,
    format: (value) => `${value}% accuracy`,
  },
  {
    key: 'targetStreak',
    title: 'Streak Target',
    label: 'Enable Streak Target',
    description: 'Optional streak goal to challenge yourself',
    min: 3,
    max: 50,
    step: 1,
    initial: 10,
    format: (value) => `${value} notes in a row`,
  },
  {
    key: 'targetNotes',
    title: 'Notes Target',
    label: 'Enable Notes Target',
    description: 'Optional total notes goal for the session',
    min: 5,
    max: 100,
    step: 5,
    initial: 20,
    format: (value) => `${value} correct notes`,
  },
];

export default function SandboxModeSettings() {
  const { pendingSettings, updateModeSettings } = useSettings();
  const sandbox = pendingSettings.modes.sandbox;

  const update = (changes: Partial<SandboxSettings>) => updateModeSettings({ sandbox: { ...sandbox, ...changes } });

  const durationLabel =
    DURATIONS.find((option) => option.value === sandbox.sessionDuration)?.label ?? `${sandbox.sessionDuration} minutes`;

  return (
    <View>
      <ModeInfo title="🎯 Sandbox Mode">
        Practice at your own pace with optional targets. Perfect for learning and improving your skills without pressure!
      </ModeInfo>

      <SettingGroup label="Session Duration" description="How long your practice session will last">
        <Choices
          accessibilityLabel="Session duration"
          value={sandbox.sessionDuration}
          onChange={(sessionDuration) => update({ sessionDuration })}
          options={DURATIONS}
        />
      </SettingGroup>

      {TARGETS.map((target) => {
        const value = sandbox[target.key];
        return (
          <SettingGroup
            key={target.key}
            label={target.title}
            badge={value !== undefined ? target.format(value) : undefined}
            description={target.description}
          >
            <ToggleRow
              label={target.label}
              value={value !== undefined}
              onChange={(on) => update({ [target.key]: on ? target.initial : undefined })}
            />
            {value !== undefined && (
              <Slider
                accessibilityLabel={target.title}
                valueText={target.format(value)}
                value={value}
                min={target.min}
                max={target.max}
                step={target.step}
                onChange={(next) => update({ [target.key]: next })}
              />
            )}
          </SettingGroup>
        );
      })}

      <SessionPreview
        rows={[
          ['Duration:', durationLabel],
          ['Accuracy Target:', sandbox.targetAccuracy ? `${sandbox.targetAccuracy}%` : 'None (open practice)'],
          ['Streak Target:', sandbox.targetStreak ? `${sandbox.targetStreak} notes` : 'None (no pressure)'],
          ['Notes Target:', sandbox.targetNotes ? `${sandbox.targetNotes} correct notes` : 'None (practice freely)'],
          ['Tracked Stats:', 'All metrics, comprehensive report'],
        ]}
      />
    </View>
  );
}
