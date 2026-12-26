/** Buttons and pills shared by the phone versions of the web components. */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, gradients, MIN_TAP } from './theme';

type ButtonVariant =
  | 'primary' // .primary-button: green
  | 'secondary' // .secondary-button: blue
  | 'action-primary' // GameEndModal .action-button.primary: green gradient
  | 'action-secondary'; // GameEndModal .action-button.secondary: blue-purple gradient

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variantStyles[variant],
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text style={[styles.label, variant.startsWith('action') && styles.actionLabel]}>{label}</Text>
    </Pressable>
  );
}

/** A rounded label on a gradient, like the web app's progress and completion pills. */
export function Pill({ children, gradient, shadow }: { children: ReactNode; gradient: string; shadow: string }) {
  return (
    <View style={[styles.pill, { backgroundImage: gradient, boxShadow: shadow }]}>
      <Text style={styles.pillText}>{children}</Text>
    </View>
  );
}

const variantStyles = StyleSheet.create({
  primary: { backgroundColor: colors.primaryButton },
  secondary: { backgroundColor: colors.secondaryButton },
  'action-primary': {
    backgroundImage: gradients.actionPrimary,
    boxShadow: '0 4px 12px rgba(40, 167, 69, 0.3)',
    borderRadius: 10,
  },
  'action-secondary': {
    backgroundImage: gradients.actionSecondary,
    boxShadow: '0 4px 12px rgba(0, 123, 255, 0.3)',
    borderRadius: 10,
  },
});

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TAP,
    minWidth: 180,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { backgroundColor: colors.disabledButton, backgroundImage: [], boxShadow: [] },
  pressed: { opacity: 0.85 },
  label: { color: 'white', fontSize: 16 },
  actionLabel: { fontWeight: '600' },
  pill: { alignSelf: 'center', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16 },
  pillText: { color: 'white', fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
