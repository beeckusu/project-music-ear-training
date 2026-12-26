/**
 * Form controls for the phone settings tabs. React Native has no range input,
 * select or checkbox, so these stand in for them:
 * - Slider for `<input type="range">`, written in plain JS so it needs no new native module.
 * - Choices (a row of buttons) for `<select>` and radio groups.
 * - ToggleRow (React Native's Switch) for checkboxes.
 * Colours follow Settings.css.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { positionOfValue, snapToStep, valueAtPosition } from './sliderMath';
import { colors, gradients, MIN_TAP } from './theme';

/** A labelled block, like the web's `.setting-group`. `badge` is the pill at the right of the label. */
export function SettingGroup({
  label,
  badge,
  description,
  children,
}: {
  label: string;
  badge?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.group}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupLabel}>{label}</Text>
        {badge !== undefined && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </View>
      {children}
      {description !== undefined && <Text style={styles.description}>{description}</Text>}
    </View>
  );
}

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  accessibilityLabel: string;
  /** What a screen reader says for the current value, e.g. "3 seconds". */
  valueText?: string;
  /** Text under each end of the track. */
  minLabel?: string;
  maxLabel?: string;
}

const THUMB = 28;

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  accessibilityLabel,
  valueText,
  minLabel,
  maxLabel,
}: SliderProps) {
  const [width, setWidth] = useState(0);

  // The responder is created once, so it reads the latest props through this ref.
  const latest = useRef({ value, min, max, step, onChange, width });
  latest.current = { value, min, max, step, onChange, width };
  const grantX = useRef(0);

  const responder = useMemo(() => {
    const moveTo = (x: number) => {
      const { value: current, min: lo, max: hi, step: by, onChange: change, width: w } = latest.current;
      const next = valueAtPosition(x, w, lo, hi, by);
      if (next !== current) change(next);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Keep the drag when the settings ScrollView would like to scroll instead.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        // The thumb and fill ignore touches, so this is always relative to the track.
        grantX.current = event.nativeEvent.locationX;
        moveTo(grantX.current);
      },
      onPanResponderMove: (_event, gesture) => moveTo(grantX.current + gesture.dx),
    });
  }, []);

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const delta = event.nativeEvent.actionName === 'increment' ? step : -step;
    const next = snapToStep(value + delta, min, max, step);
    if (next !== value) onChange(next);
  };

  const left = positionOfValue(value, min, max) * width;

  return (
    <View>
      <View
        style={styles.sliderTouchArea}
        onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ min, max, now: value, text: valueText }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={onAccessibilityAction}
        {...responder.panHandlers}
      >
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, { width: left }]} />
        </View>
        <View style={[styles.thumb, { left: left - THUMB / 2 }]} pointerEvents="none" />
      </View>
      {(minLabel !== undefined || maxLabel !== undefined) && (
        <View style={styles.rangeLabels}>
          <Text style={styles.rangeLabel}>{minLabel}</Text>
          <Text style={styles.rangeLabel}>{maxLabel}</Text>
        </View>
      )}
    </View>
  );
}

export interface ChoiceOption<T> {
  value: T;
  label: string;
  disabled?: boolean;
}

/** One-of-many buttons, standing in for a `<select>` or a radio group. */
export function Choices<T extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
  compact = false,
}: {
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  /** Square buttons sized for a single digit or note name, like the web octave buttons. */
  compact?: boolean;
}) {
  return (
    <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const selected = option.value === value;
        const disabled = option.disabled === true;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[
              styles.choice,
              compact && styles.choiceCompact,
              selected && styles.choiceSelected,
              disabled && styles.choiceDisabled,
            ]}
          >
            <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A checkbox with its label, drawn as a switch. */
export function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.brand, false: '#cccccc' }}
        thumbColor="white"
      />
    </View>
  );
}

/** The web's `.reset-button`. */
export function ResetButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.reset, pressed && styles.pressed]}
    >
      <Text style={styles.resetText}>Reset to Defaults</Text>
    </Pressable>
  );
}

/** The heading and blurb at the top of a mode's own options (`.mode-info`). */
export function ModeInfo({ title, children }: { title: string; children: string }) {
  return (
    <View style={styles.modeInfo}>
      <Text style={styles.modeInfoTitle}>{title}</Text>
      <Text style={styles.modeInfoText}>{children}</Text>
    </View>
  );
}

/** The "Session Preview" box under a mode's options (`.mode-preview`). */
export function SessionPreview({ rows }: { rows: readonly (readonly [label: string, value: string])[] }) {
  return (
    <View style={styles.preview}>
      <Text style={styles.previewTitle}>Session Preview</Text>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.previewRow}>
          <Text style={styles.previewLabel}>{label}</Text>
          <Text style={styles.previewValue}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 20 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  groupLabel: { fontSize: 15, fontWeight: '500', color: '#555', flexShrink: 1 },
  badge: { backgroundImage: gradients.app, borderRadius: 20, paddingVertical: 4, paddingHorizontal: 12 },
  badgeText: { color: 'white', fontSize: 12, fontWeight: '600' },
  description: { fontSize: 13, color: colors.muted, marginTop: 6, lineHeight: 18 },

  sliderTouchArea: { height: MIN_TAP, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: '#dee2e6', overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.brand },
  thumb: {
    position: 'absolute',
    top: (MIN_TAP - THUMB) / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: colors.brand,
    boxShadow: '0 2px 6px rgba(102, 126, 234, 0.4)',
  },
  rangeLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  rangeLabel: { fontSize: 12, color: colors.muted },

  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    minHeight: MIN_TAP,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: '#dee2e6',
    borderRadius: 8,
    backgroundImage: gradients.modeCard,
  },
  choiceCompact: { minWidth: MIN_TAP, paddingHorizontal: 0, alignItems: 'center' },
  choiceSelected: {
    borderColor: '#5a67d8',
    backgroundImage: gradients.app,
    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
  },
  choiceDisabled: { opacity: 0.4 },
  choiceText: { fontSize: 14, color: '#495057', fontWeight: '500' },
  choiceTextSelected: { color: 'white' },

  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TAP, gap: 12 },
  toggleLabel: { fontSize: 15, color: colors.text, flexShrink: 1 },

  reset: {
    alignSelf: 'flex-start',
    minHeight: MIN_TAP,
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
    backgroundColor: colors.muted,
  },
  resetText: { color: 'white', fontSize: 15 },
  pressed: { opacity: 0.85 },

  modeInfo: { backgroundColor: colors.subtle, borderRadius: 8, padding: 16, marginBottom: 16 },
  modeInfoTitle: { fontSize: 17, fontWeight: '600', color: colors.heading, marginBottom: 6 },
  modeInfoText: { fontSize: 14, color: colors.muted, lineHeight: 20 },

  preview: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 16, marginTop: 4 },
  previewTitle: { fontSize: 15, fontWeight: '600', color: colors.heading, marginBottom: 8 },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
  previewLabel: { fontSize: 14, color: colors.muted },
  previewValue: { fontSize: 14, color: colors.text, fontWeight: '500', flexShrink: 1, textAlign: 'right' },
});
