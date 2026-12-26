/**
 * Phone version of NoteIdentification (picked by React Native's bundler).
 *
 * It follows the web component step for step: the same GameOrchestrator
 * wiring, props, feedback line, buttons, first-time setup on "Start
 * Practice", completion controls and end-of-game modal. What it leaves out:
 * MIDI input and keyboard shortcuts (no keyboard on a phone), and the
 * chord-training modes, which aren't registered on the phone yet (see
 * game/modes/noteTrainingModes.native.ts).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SETTINGS_TABS } from '../constants';
import { GameOrchestrator } from '../game/GameOrchestrator';
import type { IGameMode } from '../game/IGameMode';
import { useChordStats } from '../hooks/useChordStats';
import { useGameHistory } from '../hooks/useGameHistory';
import { useSettings } from '../hooks/useSettings';
import { RoundState } from '../machines/types';
import { colors, gradients } from '../native/theme';
import { Button, Pill } from '../native/ui';
import type { GameStats, GuessAttempt, NoteTrainingSessionResults, SandboxGameState } from '../types/game';
import type { NoteHighlight, NoteWithOctave } from '../types/music';
import { audioEngine } from '../utils/audioEngine';
import GameEndModal from './GameEndModal';
import PianoKeyboard from './PianoKeyboard';

export interface GameStateUpdateData {
  currentStreak: number;
  longestStreak: number;
  targetAccuracy?: number;
  targetStreak?: number;
  targetNotes?: number;
  correctAttempts: number;
}

interface NoteIdentificationProps {
  onGuessAttempt?: (attempt: GuessAttempt) => void;
  isPaused?: boolean;
  onPauseChange?: (paused: boolean) => void;
  resetTrigger?: number;
  onGameComplete?: (stats: GameStats) => void;
  onScoreReset?: () => void;
  onGameStateUpdate?: (data: GameStateUpdateData) => void;
}

export default function NoteIdentification({
  onGuessAttempt,
  isPaused,
  resetTrigger,
  onGameComplete,
  onScoreReset,
  onGameStateUpdate,
}: NoteIdentificationProps) {
  const { settings, hasCompletedModeSetup, startFirstTimeSetup, openSettings } = useSettings();
  const { addSession } = useGameHistory();
  const { updateFromSession: updateChordStats } = useChordStats();

  const [currentNote, setCurrentNote] = useState<NoteWithOctave | null>(null);
  const [userGuess, setUserGuess] = useState<NoteWithOctave | null>(null);
  const [correctNoteHighlight, setCorrectNoteHighlight] = useState<NoteWithOctave | null>(null);
  const [feedback, setFeedback] = useState('Tap "Start Practice" to begin your ear training session');
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [gameStats, setGameStats] = useState<GameStats | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [sessionTimeRemaining, setSessionTimeRemaining] = useState(0);
  const [, forceUpdate] = useState({});

  const currentNoteRef = useRef<NoteWithOctave | null>(null);
  const orchestratorRef = useRef<GameOrchestrator | null>(null);
  // Set when Start Practice opened first-time setup, so the game starts as
  // soon as setup finishes instead of needing a second tap.
  const startAfterSetupRef = useRef(false);

  // The event handlers are registered once, so they read the latest callbacks through a ref.
  const callbacksRef = useRef({ onGuessAttempt, onGameComplete, onScoreReset, addSession, updateChordStats, startFirstTimeSetup });
  callbacksRef.current = { onGuessAttempt, onGameComplete, onScoreReset, addSession, updateChordStats, startFirstTimeSetup };

  const { responseTimeLimit, autoAdvanceSpeed, noteDuration } = settings.timing;
  const { selectedMode } = settings.modes;

  const orchestrator = orchestratorRef.current;
  const gameState = orchestrator?.getGameMode() as IGameMode | null;
  const isGameCompleted = orchestrator?.isCompleted() ?? false;
  const isWaitingInput = orchestrator?.isWaitingInput() ?? false;

  useEffect(() => {
    const o = new GameOrchestrator();
    orchestratorRef.current = o;
    o.start();
    o.subscribe(() => forceUpdate({}));

    o.on('roundStart', ({ context, note, feedback }) => {
      const next = context?.note ?? note ?? null;
      currentNoteRef.current = next;
      setCurrentNote(next);
      setUserGuess(null);
      setCorrectNoteHighlight(null);
      setFeedback(feedback);
    });
    o.on('guessAttempt', (attempt) => {
      setCorrectNoteHighlight(null);
      callbacksRef.current.onGuessAttempt?.(attempt);
    });
    o.on('guessResult', (result) => {
      setFeedback(result.feedback);
      forceUpdate({});
    });
    o.on('sessionComplete', ({ session, stats }) => {
      const cb = callbacksRef.current;
      cb.addSession(session);
      const results = session.results as NoteTrainingSessionResults | undefined;
      if (results?.chordTypeStats) cb.updateChordStats(results);
      setGameStats(stats);
      setIsEndModalOpen(true);
      cb.onGameComplete?.(stats);
      cb.onScoreReset?.();
    });
    o.on('feedbackUpdate', (message) => setFeedback(message));
    o.on('advanceToNextRound', () => o.beginNewRound());
    o.on('gameReset', () => {
      currentNoteRef.current = null;
      setCurrentNote(null);
      setUserGuess(null);
      setCorrectNoteHighlight(null);
      setIsEndModalOpen(false);
      setGameStats(null);
    });
    o.on('gamePaused', () => setFeedback('Game paused'));
    o.on('gameResumed', () => {
      const mode = o.getGameMode() as IGameMode | null;
      if (currentNoteRef.current && mode) setFeedback(mode.getFeedbackMessage(true));
    });
    o.on('stateChange', ({ roundState }) => {
      // After a timeout the correct key lights up until the next round starts.
      if (roundState === RoundState.TIMEOUT_INTERMISSION && currentNoteRef.current) {
        setCorrectNoteHighlight(currentNoteRef.current);
      }
      if (roundState === RoundState.WAITING_INPUT) setCorrectNoteHighlight(null);
    });
    o.on('requestFirstTimeSetup', () => {
      startAfterSetupRef.current = true;
      callbacksRef.current.startFirstTimeSetup();
    });

    return () => {
      o.stop();
      orchestratorRef.current = null;
    };
  }, []);

  // Keep the synth's volume and instrument in step with settings (the web app does this in its Audio tab).
  useEffect(() => {
    audioEngine.setVolume(settings.audio.volume);
    audioEngine.setInstrument(settings.audio.instrument);
  }, [settings.audio.volume, settings.audio.instrument]);

  useEffect(() => {
    if (!orchestratorRef.current || !selectedMode) return;
    try {
      if (selectedMode === 'sandbox' && settings.modes.sandbox?.sessionDuration) {
        setSessionTimeRemaining(settings.modes.sandbox.sessionDuration * 60);
      }
      orchestratorRef.current.applySettings(
        selectedMode,
        settings.modes,
        settings.noteFilter,
        noteDuration,
        responseTimeLimit,
        autoAdvanceSpeed,
        (time) => setTimeRemaining(time),
        (time) => setSessionTimeRemaining(time),
      );
    } catch (error) {
      console.error('Failed to create game state:', error);
    }
  }, [selectedMode, settings, noteDuration, responseTimeLimit, autoAdvanceSpeed]);

  const prevIsPausedRef = useRef(isPaused);
  useEffect(() => {
    const o = orchestratorRef.current;
    if (!o || prevIsPausedRef.current === isPaused) return;
    const wasPaused = prevIsPausedRef.current;
    prevIsPausedRef.current = isPaused;
    if (isPaused && !wasPaused) o.pauseGame();
    else if (!isPaused && wasPaused) o.resumeGame();
  }, [isPaused]);

  // Start the game once first-time setup completes. Declared after the
  // settings and pause effects so the chosen mode is applied and the setup
  // modal's auto-pause has lifted before the first round begins.
  useEffect(() => {
    if (!startAfterSetupRef.current || !hasCompletedModeSetup || isPaused) return;
    startAfterSetupRef.current = false;
    orchestratorRef.current?.startPractice(true, false);
  }, [hasCompletedModeSetup, isPaused]);

  useEffect(() => {
    if (resetTrigger && resetTrigger > 0) orchestratorRef.current?.userReset();
  }, [resetTrigger]);

  // Sandbox stats for the score tracker. The game state changes in place, so
  // this runs after every render; the parent must ignore unchanged values.
  useEffect(() => {
    if (!onGameStateUpdate || !gameState || gameState.getMode() !== 'sandbox') return;
    const state = gameState as unknown as SandboxGameState;
    onGameStateUpdate({
      currentStreak: state.currentStreak,
      longestStreak: state.longestStreak,
      targetAccuracy: state.targetAccuracy,
      targetStreak: state.targetStreak,
      targetNotes: state.targetNotes,
      correctAttempts: state.correctAttempts,
    });
  });

  const handlePlayAgain = useCallback(() => {
    currentNoteRef.current = null;
    setCurrentNote(null);
    setUserGuess(null);
    setCorrectNoteHighlight(null);
    setIsEndModalOpen(false);
    setGameStats(null);
    orchestratorRef.current?.playAgain();
  }, []);

  const handleChangeSettings = useCallback(() => {
    setIsEndModalOpen(false);
    openSettings(SETTINGS_TABS.MODES);
  }, [openSettings]);

  const handleKey = useCallback(
    (note: NoteWithOctave) => {
      const o = orchestratorRef.current;
      const context = o?.getRoundContext();
      if (!o || !context) return;
      if (gameState?.onPianoKeyClick) {
        gameState.onPianoKeyClick(note, context);
        setUserGuess(note);
        o.handleUserAction({ type: 'piano_click', note }, context);
      } else {
        setUserGuess(note);
        o.submitGuess(note);
      }
    },
    [gameState],
  );

  const highlights = useMemo((): NoteHighlight[] => {
    const list: NoteHighlight[] = [];
    if (userGuess) list.push({ note: userGuess, type: 'highlighted' });
    if (correctNoteHighlight) list.push({ note: correctNoteHighlight, type: 'error' });
    return list;
  }, [userGuess, correctNoteHighlight]);

  if (!gameState) return <Text style={styles.loading}>Loading game state...</Text>;

  return (
    <View style={styles.container}>
      {!isGameCompleted && !!feedback && (
        <View style={styles.feedback}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      )}

      {gameState.modeDisplay({
        responseTimeLimit,
        currentNote: !!currentNote,
        isPaused: !!isPaused,
        timeRemaining,
        sessionTimeRemaining,
        onTimerUpdate: setTimeRemaining,
        onAdvanceRound: (delayMs = 1000) => orchestratorRef.current?.handleAutoAdvance(delayMs),
        onPlayAgain: handlePlayAgain,
      })}

      <View style={styles.controls}>
        {isGameCompleted ? (
          <View style={styles.completion}>
            <Pill gradient={gradients.success} shadow="0 4px 12px rgba(40, 167, 69, 0.3)">
              {gameState.getCompletionMessage() || '🎉 Game Complete! Piano is now in free play mode.'}
            </Pill>
            <View style={styles.completionActions}>
              <Button label="📊 View Scores" onPress={() => setIsEndModalOpen(true)} />
              <Button label="🔄 Play Again" variant="secondary" onPress={handlePlayAgain} />
              <Button label="⚙️ Change Settings" variant="secondary" onPress={handleChangeSettings} />
            </View>
          </View>
        ) : (
          <>
            <Button
              label={isPaused ? 'Paused' : currentNote ? 'Play Note Again' : 'Start Practice'}
              disabled={!!isPaused}
              onPress={() => {
                const o = orchestratorRef.current;
                if (!o) return;
                if (currentNote) o.replayNoteAction();
                // The orchestrator asks for first-time setup if no mode has been chosen yet.
                else o.startPractice(hasCompletedModeSetup, !!isPaused);
              }}
            />
            {currentNote && !isPaused && (
              <Button label="Next Note" variant="secondary" onPress={() => orchestratorRef.current?.skipNote()} />
            )}
          </>
        )}
      </View>

      <View style={isPaused && styles.paused} pointerEvents={isPaused ? 'none' : 'auto'}>
        <PianoKeyboard
          onNoteClick={handleKey}
          highlights={highlights}
          disabled={!isWaitingInput}
          preventNoteRestart
          monoMode
        />
      </View>

      {gameStats && (
        <GameEndModal
          isOpen={isEndModalOpen}
          onClose={() => setIsEndModalOpen(false)}
          gameStats={gameStats}
          gameState={gameState}
          mode={selectedMode}
          settings={gameState.getSessionSettings()}
          sessionResults={gameState.getSessionResults(gameStats)}
          onPlayAgain={handlePlayAgain}
          onChangeSettings={handleChangeSettings}
          onViewScores={() => setIsEndModalOpen(true)}
        />
      )}
    </View>
  );
}

// NoteIdentification.css, at its phone breakpoint
const styles = StyleSheet.create({
  container: { paddingVertical: 8 },
  loading: { textAlign: 'center', color: colors.text },
  feedback: { minHeight: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  feedbackText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text,
    backgroundColor: '#f5f5f5',
    borderLeftWidth: 3,
    borderLeftColor: colors.primaryButton,
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    overflow: 'hidden',
    textAlign: 'center',
  },
  controls: { alignItems: 'center', gap: 12, marginBottom: 16 },
  completion: { alignItems: 'center', gap: 16 },
  completionActions: { alignItems: 'center', gap: 12 },
  paused: { opacity: 0.5 },
});
