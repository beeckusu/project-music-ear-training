/** Phone version of ScoreTracker (picked by React Native's bundler); same props and layout. */
import { StyleSheet, Text, View } from 'react-native';

import { gradients } from '../native/theme';

interface ScoreTrackerProps {
  correct: number;
  total: number;
  onReset: () => void;
  currentStreak?: number;
  longestStreak?: number;
  targetAccuracy?: number;
  targetStreak?: number;
  targetNotes?: number;
}

export default function ScoreTracker({
  correct,
  total,
  longestStreak,
  targetAccuracy,
  targetStreak,
  targetNotes,
}: ScoreTrackerProps) {
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const hasTargets = targetAccuracy !== undefined || targetStreak !== undefined || targetNotes !== undefined;

  return (
    <View style={styles.tracker}>
      <View style={styles.items}>
        <Item label="Score:" value={`${correct}/${total}`} />
        <Item
          label="Accuracy:"
          value={`${accuracy}%${targetAccuracy !== undefined ? ` / ${targetAccuracy}%` : ''}`}
          met={targetAccuracy !== undefined && accuracy >= targetAccuracy}
        />
        {longestStreak !== undefined && (
          <Item
            label="Streak:"
            value={`${longestStreak}${targetStreak !== undefined ? ` / ${targetStreak}` : ''}`}
            met={targetStreak !== undefined && longestStreak >= targetStreak}
          />
        )}
        {hasTargets && targetNotes !== undefined && (
          <Item label="Target Notes:" value={`${correct} / ${targetNotes}`} met={correct >= targetNotes} />
        )}
      </View>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${accuracy}%` }]} />
      </View>
    </View>
  );
}

function Item({ label, value, met = false }: { label: string; value: string; met?: boolean }) {
  return (
    <View style={styles.item}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, met && styles.met]}>{value}</Text>
    </View>
  );
}

// ScoreTracker.css
const styles = StyleSheet.create({
  tracker: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginVertical: 16,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
  },
  items: { flexDirection: 'row', marginBottom: 12 },
  item: { flex: 1, alignItems: 'center' },
  label: { fontSize: 14, color: '#666', fontWeight: '500', textAlign: 'center' },
  value: { fontSize: 18, color: '#333', fontWeight: '700', marginTop: 2 },
  met: { color: '#4CAF50' },
  progressBar: { height: 12, backgroundColor: '#e0e0e0', borderRadius: 6, overflow: 'hidden', marginTop: 3 },
  progressFill: { height: '100%', borderRadius: 6, backgroundImage: gradients.scoreProgress },
});
