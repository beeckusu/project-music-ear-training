import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import GuessHistory from '../components/GuessHistory';
import NoteIdentification, { type GameStateUpdateData } from '../components/NoteIdentification';
import ScoreTracker from '../components/ScoreTracker';
import SettingsButton from '../components/SettingsButton';
import SettingsModal from '../components/SettingsModal';
import { EAR_TRAINING_SUB_MODES, TRAINING_MODES } from '../constants';
import { useSettings } from '../hooks/useSettings';
import { gradients, MIN_TAP } from '../native/theme';
import type { GuessAttempt } from '../types/game';

/**
 * The phone's version of App.tsx, laid out the same way: a header with pause
 * and settings, then one white card holding the score, recent attempts and
 * the game. Every component here is the phone twin of the web one.
 */
export default function PracticeScreen() {
  const { isSettingsOpen, closeSettings, settings, commitPendingSettings } = useSettings();
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [guessHistory, setGuessHistory] = useState<GuessAttempt[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [sandboxStats, setSandboxStats] = useState<GameStateUpdateData | null>(null);
  const [gameResetTrigger, setGameResetTrigger] = useState(0);

  const isEarTrainingMode = settings.trainingType === TRAINING_MODES.EAR_TRAINING;

  // Pause while settings are open, as the web app does.
  useEffect(() => {
    setIsPaused(isSettingsOpen);
  }, [isSettingsOpen]);

  const handleGuessAttempt = (attempt: GuessAttempt) => {
    setGuessHistory((prev) => [...prev, attempt]);
    setScore((prev) => ({ correct: prev.correct + (attempt.isCorrect ? 1 : 0), total: prev.total + 1 }));
  };

  // NoteIdentification reports after every render; keep the old object when nothing changed.
  const handleSandboxStatsUpdate = (next: GameStateUpdateData) => {
    setSandboxStats((prev) =>
      prev && (Object.keys(next) as (keyof GameStateUpdateData)[]).every((k) => prev[k] === next[k]) ? prev : next,
    );
  };

  const resetScore = () => {
    setScore({ correct: 0, total: 0 });
    setGuessHistory([]);
    setSandboxStats(null);
  };

  const resetGame = () => {
    commitPendingSettings();
    resetScore();
    setIsPaused(false);
    setGameResetTrigger((n) => n + 1);
    closeSettings();
  };

  const gameIsPaused = isPaused || isSettingsOpen;

  return (
    <View style={styles.app}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={gameIsPaused ? 'Resume' : 'Pause'}
              disabled={isSettingsOpen}
              onPress={() => setIsPaused((p) => !p)}
              style={({ pressed }) => [styles.pauseButton, pressed && styles.pressed]}
            >
              <Text style={styles.pauseIcon}>{gameIsPaused ? '▶️' : '⏸️'}</Text>
            </Pressable>
            <SettingsButton />
            <Text style={styles.title} accessibilityRole="header">Music Practice App</Text>
            <Text style={styles.subtitle}>Improve your ear training with interactive exercises</Text>
          </View>

          <View style={styles.main}>
            {isEarTrainingMode && settings.modes.selectedMode === EAR_TRAINING_SUB_MODES.SANDBOX && (
              <ScoreTracker
                correct={score.correct}
                total={score.total}
                onReset={resetScore}
                currentStreak={sandboxStats?.currentStreak}
                longestStreak={sandboxStats?.longestStreak}
                targetAccuracy={sandboxStats?.targetAccuracy}
                targetStreak={sandboxStats?.targetStreak}
                targetNotes={sandboxStats?.targetNotes}
              />
            )}
            {isEarTrainingMode && <GuessHistory attempts={guessHistory} />}

            <NoteIdentification
              onGuessAttempt={handleGuessAttempt}
              isPaused={gameIsPaused}
              resetTrigger={gameResetTrigger}
              onScoreReset={resetScore}
              onGameStateUpdate={handleSandboxStatsUpdate}
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      <SettingsModal onRestartGame={resetGame} />
    </View>
  );
}

// App.css, at its phone breakpoint
const styles = StyleSheet.create({
  app: { flex: 1, backgroundImage: gradients.app },
  safe: { flex: 1 },
  scroll: { padding: 8, paddingBottom: 32 },
  header: { alignItems: 'center', marginBottom: 24, paddingTop: 8, paddingHorizontal: MIN_TAP + 4 },
  pauseButton: {
    position: 'absolute',
    top: 4,
    left: 4,
    minWidth: MIN_TAP,
    minHeight: MIN_TAP,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
  },
  pressed: { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  pauseIcon: { fontSize: 19, color: 'white' },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: { fontSize: 16, color: 'white', opacity: 0.9, textAlign: 'center' },
  main: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 12,
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
  },
});
