/** Phone version of GuessHistory (picked by React Native's bundler); same props and layout. */
import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { monospace } from '../native/theme';
import type { GuessAttempt } from '../types/game';

interface GuessHistoryProps {
  attempts: GuessAttempt[];
  maxDisplay?: number;
}

const formatNote = (note: { note: string; octave: number }) => `${note.note}${note.octave}`;

export default function GuessHistory({ attempts, maxDisplay = 10 }: GuessHistoryProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const recentAttempts = attempts.slice(-maxDisplay);

  // Keep the newest attempt in view, as the web strip does.
  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [attempts.length]);

  return (
    <View style={styles.history}>
      <Text style={styles.title} accessibilityRole="header">Recent Attempts</Text>
      {attempts.length === 0 ? (
        <Text style={styles.empty}>Make your first guess to see attempts here</Text>
      ) : (
        <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
          {recentAttempts.map((attempt) => (
            <View
              key={attempt.id}
              style={[styles.item, attempt.isCorrect ? styles.correct : styles.incorrect]}
              accessibilityLabel={attempt.isCorrect ? 'Correct' : 'Incorrect'}
            >
              <Text style={[styles.guessText, attempt.isCorrect ? styles.correctText : styles.incorrectText]}>
                {attempt.isCorrect
                  ? `${formatNote(attempt.actualNote)} ✓`
                  : `${formatNote(attempt.actualNote)} → ${attempt.guessedNote ? formatNote(attempt.guessedNote) : '?'} ✗`}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

// GuessHistory.css, at its phone breakpoint
const styles = StyleSheet.create({
  history: {
    marginTop: 12,
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    height: 75,
  },
  title: { fontSize: 13, color: '#495057', fontWeight: '600', marginBottom: 6 },
  list: { gap: 8, paddingBottom: 4 },
  item: {
    minWidth: 60,
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  correct: { backgroundColor: '#d4edda', borderColor: '#28a745' },
  incorrect: { backgroundColor: '#f8d7da', borderColor: '#dc3545' },
  guessText: { fontWeight: '600', fontFamily: monospace, fontSize: 11 },
  correctText: { color: '#155724' },
  incorrectText: { color: '#721c24' },
  empty: { flex: 1, textAlign: 'center', textAlignVertical: 'center', color: '#6c757d', fontSize: 12, fontStyle: 'italic', paddingTop: 10 },
});
