/**
 * Phone version of TimerCircular (picked by React Native's bundler): the same
 * ring as the web timer, emptying and turning green → yellow → red, with the
 * seconds left in the middle. Same props.
 */
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors } from '../native/theme';

interface TimerCircularProps {
  timeLimit: number; // seconds
  timeRemaining: number; // seconds
  isActive: boolean;
  onTimeUp?: () => void;
}

const SIZE = 120;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = RADIUS * Math.PI * 2;

export default function TimerCircular({ timeLimit, timeRemaining, isActive, onTimeUp }: TimerCircularProps) {
  const progress = timeLimit > 0 ? Math.max(0, (timeRemaining / timeLimit) * 100) : 100;
  const ringColor = progress > 60 ? colors.success : progress > 30 ? colors.warning : colors.danger;
  const timeColor = !isActive ? colors.muted : progress <= 10 ? '#e74c3c' : progress <= 30 ? '#f39c12' : colors.heading;

  useEffect(() => {
    if (timeRemaining <= 0 && isActive && onTimeUp) onTimeUp();
  }, [timeRemaining, isActive, onTimeUp]);

  return (
    <View
      style={styles.container}
      accessibilityRole="timer"
      accessibilityLabel={`${Math.ceil(timeRemaining)} seconds left`}
    >
      <Svg width={SIZE} height={SIZE} style={!isActive && styles.paused}>
        <Circle stroke="#e9ecef" strokeWidth={STROKE} fill="transparent" r={RADIUS} cx={SIZE / 2} cy={SIZE / 2} />
        <Circle
          stroke={ringColor}
          strokeWidth={STROKE}
          fill="transparent"
          r={RADIUS}
          cx={SIZE / 2}
          cy={SIZE / 2}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE - (progress / 100) * CIRCUMFERENCE}
          strokeLinecap="round"
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      <View style={styles.content}>
        <Text style={[styles.time, { color: timeColor }]}>{Math.ceil(timeRemaining)}</Text>
        <Text style={styles.label}>SECONDS</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', marginVertical: 12, alignSelf: 'center' },
  paused: { opacity: 0.6 },
  content: { position: 'absolute', alignItems: 'center' },
  time: { fontSize: 24, fontWeight: '700', lineHeight: 26 },
  label: { fontSize: 10, color: colors.muted, fontWeight: '500', letterSpacing: 0.5, marginTop: 2 },
});
