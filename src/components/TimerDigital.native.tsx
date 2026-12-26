/**
 * Phone version of TimerDigital (picked by React Native's bundler): the web
 * timer's blue monospace clock, grey while paused. Same props.
 */
import { StyleSheet, Text, View } from 'react-native';

import { colors, monospace } from '../native/theme';
import { formatClock } from '../utils/formatClock';

interface TimerDigitalProps {
  elapsedTime: number; // seconds
  isActive: boolean;
  showProgress?: boolean;
  targetTime?: number;
}

export default function TimerDigital({ elapsedTime, isActive, showProgress = false, targetTime }: TimerDigitalProps) {
  const progress = targetTime && targetTime > 0 ? Math.min((elapsedTime / targetTime) * 100, 100) : 0;
  return (
    <View style={styles.container} accessibilityRole="timer">
      <Text style={[styles.time, !isActive && styles.paused]}>{formatClock(elapsedTime)}</Text>
      {showProgress && targetTime ? <Text style={styles.progress}>{Math.round(progress)}%</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginVertical: 8 },
  time: { fontSize: 24, fontWeight: '700', color: colors.timerBlue, fontFamily: monospace, marginBottom: 4 },
  paused: { color: colors.muted },
  progress: { fontSize: 10, color: '#495057', marginTop: 4 },
});
