/** Phone version of RushModeDisplay (picked by React Native's bundler); same props and layout. */
import { useEffect } from 'react';
import { View } from 'react-native';

import type { CommonDisplayProps } from '../../game/GameStateFactory';
import { gradients } from '../../native/theme';
import { Pill } from '../../native/ui';
import type { RushGameState, RushModeSettings } from '../../types/game';
import TimerCircular from '../TimerCircular';
import TimerDigital from '../TimerDigital';
import { modeStyles, pillShadows } from './modeDisplayStyles.native';

interface RushModeDisplayProps extends CommonDisplayProps {
  gameState: RushGameState;
  rushSettings: RushModeSettings;
}

export default function RushModeDisplay({
  gameState,
  rushSettings,
  responseTimeLimit,
  currentNote,
  isPaused,
  timeRemaining,
  onTimerUpdate,
}: RushModeDisplayProps) {
  const isTimerActive = currentNote && !gameState.isCompleted && !isPaused;

  useEffect(() => {
    if (timeRemaining !== undefined) onTimerUpdate?.(timeRemaining, isTimerActive);
  }, [timeRemaining, isTimerActive, onTimerUpdate]);

  return (
    <>
      {(currentNote || gameState.isCompleted) && (
        <View style={modeStyles.timerSection}>
          <TimerDigital
            elapsedTime={gameState.elapsedTime}
            isActive={!gameState.isCompleted && gameState.startTime !== undefined}
          />
          <Pill gradient={gradients.rushPill} shadow={pillShadows.rush}>
            {gameState.isCompleted
              ? `🎉 Completed! ${gameState.correctCount}/${rushSettings.targetNotes} notes - Free play mode`
              : `Progress: ${gameState.correctCount}/${rushSettings.targetNotes} correct notes`}
          </Pill>
        </View>
      )}

      {responseTimeLimit && currentNote && !gameState.isCompleted ? (
        <View style={modeStyles.timerSection}>
          <TimerCircular timeLimit={responseTimeLimit} timeRemaining={timeRemaining ?? 0} isActive={isTimerActive} />
        </View>
      ) : null}
    </>
  );
}
