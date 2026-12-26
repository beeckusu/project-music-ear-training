/**
 * Phone version of SurvivalModeSettings (picked by React Native's bundler):
 * how long to survive, how fast health drains, and how much a right or wrong
 * note heals or hurts.
 */
import { View } from 'react-native';

import { useSettings } from '../../hooks/useSettings';
import { Choices, ModeInfo, SessionPreview, SettingGroup, Slider } from '../../native/settingsControls';
import type { SurvivalModeSettings as SurvivalSettings } from '../../types/game';

const DURATIONS = [
  { value: 1, label: '1 minute - Quick Survival' },
  { value: 3, label: '3 minutes - Standard Challenge' },
  { value: 5, label: '5 minutes - Extended Trial' },
  { value: 10, label: '10 minutes - Endurance Test' },
] as const;

const DRAIN_RATES = [
  { value: 1, label: 'Slow (1 HP/sec)' },
  { value: 2, label: 'Normal (2 HP/sec)' },
  { value: 3, label: 'Fast (3 HP/sec)' },
  { value: 4, label: 'Brutal (4 HP/sec)' },
] as const;

export default function SurvivalModeSettings() {
  const { pendingSettings, updateModeSettings } = useSettings();
  const survival = pendingSettings.modes.survival;

  const update = (changes: Partial<SurvivalSettings>) => updateModeSettings({ survival: { ...survival, ...changes } });

  return (
    <View>
      <ModeInfo title="❤️ Survival Mode">
        Survive for the target duration while managing your health. Health drains over time but recovers with correct notes!
      </ModeInfo>

      <SettingGroup label="Session Duration" description="How long you need to survive to win">
        <Choices
          accessibilityLabel="Session duration"
          value={survival.sessionDuration}
          onChange={(sessionDuration) => update({ sessionDuration })}
          options={DURATIONS}
        />
      </SettingGroup>

      <SettingGroup label="Health Drain Rate" description="How quickly your health decreases over time">
        <Choices
          accessibilityLabel="Health drain rate"
          value={survival.healthDrainRate}
          onChange={(healthDrainRate) => update({ healthDrainRate })}
          options={DRAIN_RATES}
        />
      </SettingGroup>

      <SettingGroup
        label="Health Recovery"
        badge={`${survival.healthRecovery} HP per correct note`}
        description="Health gained when you guess correctly"
      >
        <Slider
          accessibilityLabel="Health recovery"
          valueText={`${survival.healthRecovery} HP per correct note`}
          value={survival.healthRecovery}
          min={5}
          max={30}
          onChange={(healthRecovery) => update({ healthRecovery })}
        />
      </SettingGroup>

      <SettingGroup
        label="Wrong Note Penalty"
        badge={`${survival.healthDamage} HP lost per wrong note`}
        description="Health lost when you guess incorrectly"
      >
        <Slider
          accessibilityLabel="Wrong note penalty"
          valueText={`${survival.healthDamage} HP lost per wrong note`}
          value={survival.healthDamage}
          min={10}
          max={50}
          onChange={(healthDamage) => update({ healthDamage })}
        />
      </SettingGroup>

      <SessionPreview
        rows={[
          ['Survive For:', `${survival.sessionDuration} minutes`],
          ['Health Drain:', `${survival.healthDrainRate} HP/second`],
          ['Win Condition:', 'Survive with health > 0'],
          ['Tracked Stats:', 'Final health, accuracy, survival time'],
        ]}
      />
    </View>
  );
}
