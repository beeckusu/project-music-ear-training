/** Phone version of SandboxModeDisplay (picked by React Native's bundler); same props and layout. */
import { useEffect } from 'react';
import { Text, View } from 'react-native';

import type { CommonDisplayProps } from '../../game/GameStateFactory';
import { gradients } from '../../native/theme';
import { Pill } from '../../native/ui';
import type { SandboxGameState } from '../../types/game';
import TimerCircular from '../TimerCircular';
import TimerDigital from '../TimerDigital';
import { modeStyles, pillShadows } from './modeDisplayStyles.native';

interface SandboxModeDisplayProps extends CommonDisplayProps {
  gameState: SandboxGameState;
}

export default function SandboxModeDisplay({
  gameState,
  responseTimeLimit,
  currentNote,
  isPaused,
  timeRemaining,
  sessionTimeRemaining,
  onTimerUpdate,
}: SandboxModeDisplayProps) {
  const isTimerActive = currentNote && !gameState.isCompleted && !isPaused;
  const sessionTimerIsActive = gameState.startTime !== undefined && !gameState.isCompleted && !isPaused;

  useEffect(() => {
    if (timeRemaining !== undefined) onTimerUpdate?.(timeRemaining, isTimerActive);
  }, [timeRemaining, isTimerActive, onTimerUpdate]);

  return (
    <>
      {(currentNote || gameState.isCompleted) && (
        <View style={modeStyles.sandboxSection}>
          <View style={modeStyles.centered}>
            <TimerDigital elapsedTime={sessionTimeRemaining ?? 0} isActive={sessionTimerIsActive} />
            {gameState.isCompleted && <Text style={modeStyles.secondaryText}>🎯 Practice Session Complete!</Text>}
          </View>
        </View>
      )}

      {responseTimeLimit && currentNote && !gameState.isCompleted ? (
        <View style={modeStyles.timerSection}>
          <TimerCircular timeLimit={responseTimeLimit} timeRemaining={timeRemaining ?? 0} isActive={isTimerActive} />
        </View>
      ) : null}

      {!responseTimeLimit && currentNote && !gameState.isCompleted && (
        <View style={modeStyles.unlimited}>
          <Pill gradient={gradients.unlimitedPill} shadow={pillShadows.unlimited}>⏳ Unlimited Time Mode</Pill>
        </View>
      )}
    </>
  );
}
