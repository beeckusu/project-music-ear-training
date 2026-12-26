/** Phone version of SurvivalModeDisplay (picked by React Native's bundler); same props and layout. */
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CommonDisplayProps } from '../../game/GameStateFactory';
import { colors, gradients } from '../../native/theme';
import { Pill } from '../../native/ui';
import type { SurvivalGameState } from '../../types/game';
import TimerCircular from '../TimerCircular';
import TimerDigital from '../TimerDigital';
import { modeStyles, pillShadows } from './modeDisplayStyles.native';

interface SurvivalModeDisplayProps extends CommonDisplayProps {
  gameState: SurvivalGameState;
}

export default function SurvivalModeDisplay({
  gameState,
  responseTimeLimit,
  currentNote,
  isPaused,
  timeRemaining,
  onTimerUpdate,
}: SurvivalModeDisplayProps) {
  const healthPercentage = Math.round((gameState.health / gameState.maxHealth) * 100);
  const targetDurationSeconds = gameState.survivalSettings.sessionDuration * 60;
  const isTimerActive = currentNote && !gameState.isCompleted && !isPaused;
  const survivalTimeRemaining = Math.max(0, targetDurationSeconds - gameState.elapsedTime);
  const minutesRemaining = Math.floor(survivalTimeRemaining / 60);
  const secondsRemaining = Math.floor(survivalTimeRemaining % 60);

  const healthLevel = healthPercentage > 60 ? 'good' : healthPercentage > 30 ? 'warning' : 'critical';
  const healthEmoji = { good: '💚', warning: '💛', critical: '❤️' }[healthLevel];

  useEffect(() => {
    if (timeRemaining !== undefined) onTimerUpdate?.(timeRemaining, isTimerActive);
  }, [timeRemaining, isTimerActive, onTimerUpdate]);

  return (
    <>
      {(currentNote || gameState.isCompleted) && (
        <View style={modeStyles.survivalSection}>
          <View style={modeStyles.centered}>
            <TimerDigital
              elapsedTime={survivalTimeRemaining}
              isActive={!gameState.isCompleted && gameState.startTime !== undefined}
            />
            <View style={styles.pillGap}>
              <Pill gradient={gradients.survivalPill} shadow={pillShadows.survival}>
                {gameState.isCompleted
                  ? gameState.health > 0
                    ? `🎉 Survival Complete! You survived ${gameState.survivalSettings.sessionDuration} minutes!`
                    : `💀 Game Over! You survived ${Math.floor(gameState.elapsedTime / 60)}:${Math.floor(gameState.elapsedTime % 60).toString().padStart(2, '0')}`
                  : `Survive: ${minutesRemaining}:${secondsRemaining.toString().padStart(2, '0')} remaining`}
              </Pill>
            </View>
          </View>

          <View style={styles.healthSection}>
            <View style={styles.healthInfo}>
              <Text style={styles.healthLabel}>
                {healthEmoji} Health: {gameState.health}/{gameState.maxHealth} ({healthPercentage}%)
              </Text>
              <Text style={styles.healthDrain}>-{gameState.healthDrainRate} HP/sec</Text>
            </View>
            <View style={styles.healthBackground}>
              <View style={[styles.healthFill, healthFill[healthLevel], { width: `${healthPercentage}%` }]} />
            </View>
            <View style={styles.healthMechanics}>
              <Text style={styles.recovery}>+{gameState.healthRecovery} HP per correct</Text>
              <Text style={styles.damage}>-{gameState.healthDamage} HP per wrong</Text>
            </View>
          </View>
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

// SurvivalModeDisplay.css
const healthFill = StyleSheet.create({
  good: { backgroundImage: gradients.healthGood, boxShadow: '0 2px 4px rgba(40, 167, 69, 0.3)' },
  warning: { backgroundImage: gradients.healthWarning, boxShadow: '0 2px 4px rgba(255, 193, 7, 0.3)' },
  critical: { backgroundImage: gradients.healthCritical, boxShadow: '0 2px 4px rgba(220, 53, 69, 0.3)' },
});

const styles = StyleSheet.create({
  pillGap: { marginTop: 8 },
  healthSection: { gap: 8 },
  healthInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  healthLabel: { fontSize: 14, fontWeight: '500', color: colors.text },
  healthDrain: { fontSize: 14, fontWeight: '600', color: colors.danger },
  healthBackground: {
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
    overflow: 'hidden',
    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  healthFill: { height: '100%', borderRadius: 10 },
  healthMechanics: { flexDirection: 'row', justifyContent: 'space-between' },
  recovery: { fontSize: 12, fontWeight: '500', color: colors.success },
  damage: { fontSize: 12, fontWeight: '500', color: colors.danger },
});
