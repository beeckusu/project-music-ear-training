/** Phone version of SettingsButton (picked by React Native's bundler): the ⚙️ in the header's top right. */
import { Pressable, StyleSheet, Text } from 'react-native';

import { useSettings } from '../hooks/useSettings';
import { MIN_TAP } from '../native/theme';

export default function SettingsButton() {
  const { openSettings } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Settings"
      onPress={() => openSettings()}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.icon}>⚙️</Text>
    </Pressable>
  );
}

// Settings.css .settings-button
const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: MIN_TAP,
    minHeight: MIN_TAP,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
  },
  pressed: { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  icon: { fontSize: 22, color: 'white' },
});
