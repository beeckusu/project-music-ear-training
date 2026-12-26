/**
 * Phone version of GameEndModal (picked by React Native's bundler). Same
 * props and the same content: every title, stat and history row comes from
 * the game mode, as on the web. The one part left out is a mode's optional
 * extra stats section, which the modes build from web components.
 */
import { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useGameHistory } from '../hooks/useGameHistory';
import { colors, defaultEndHeaderGradient, endHeaderGradients, gradients, monospace } from '../native/theme';
import { Button } from '../native/ui';
import type { BaseGameState, GameStats } from '../types/game';

interface GameEndModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameStats: GameStats;
  gameState: BaseGameState;
  mode: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- matches the web modal's props
  settings: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- matches the web modal's props
  sessionResults?: Record<string, any>;
  onPlayAgain: () => void;
  onChangeSettings: () => void;
  onViewScores: () => void;
}

export default function GameEndModal({
  isOpen,
  onClose,
  gameStats,
  gameState,
  mode,
  settings,
  sessionResults = {},
  onPlayAgain,
  onChangeSettings,
  onViewScores,
}: GameEndModalProps) {
  const { getSessionHistory } = useGameHistory();
  const pastSessions = useMemo(() => getSessionHistory(mode, settings).slice(0, 5), [getSessionHistory, mode, settings]);
  const headerGradient = endHeaderGradients[gameState.getHeaderThemeClass(sessionResults)] ?? defaultEndHeaderGradient;

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={styles.modal} onPress={() => {}} accessible={false}>
          <ScrollView>
            <View style={[styles.header, { backgroundImage: headerGradient }]}>
              <Text style={styles.emoji}>{gameState.getCelebrationEmoji(sessionResults)}</Text>
              <Text style={styles.title} accessibilityRole="header">{gameState.getHeaderTitle(sessionResults)}</Text>
              <Text style={styles.completion}>{gameState.getModeCompletionText(sessionResults)}</Text>
              <Text style={styles.rating}>{gameState.getPerformanceRating(gameStats, sessionResults)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>

            <View style={styles.content}>
              <View>
                <Text style={styles.sectionTitle}>Your Performance</Text>
                <View style={styles.statsGrid}>
                  {gameState.getStatsItems(gameStats, sessionResults).map((stat, index) => (
                    <View key={index} style={styles.statItem}>
                      <Text style={styles.statLabel}>{stat.label}</Text>
                      <Text style={styles.statValue}>{stat.value}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {gameState.shouldShowHistory(pastSessions) && (
                <View>
                  <Text style={styles.sectionTitle}>{gameState.getHistoryTitle(settings)}</Text>
                  <View style={styles.historyList}>
                    {gameState.getHistoryItems(pastSessions).map((item, index) => (
                      <View key={index} style={styles.historyItem}>
                        <Text style={styles.historyTime}>{item.primaryStat}</Text>
                        <Text style={styles.historyAccuracy}>{item.secondaryStat}</Text>
                        <Text style={styles.historyDate}>{item.metadata}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <View style={styles.actions}>
                <Button label="🔄 Play Again" variant="action-primary" onPress={onPlayAgain} />
                <Button label="📊 View Scores" variant="action-secondary" onPress={onViewScores} />
                <Button label="⚙️ Change Settings" variant="action-secondary" onPress={onChangeSettings} />
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// GameEndModal.css, at its phone breakpoint
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundImage: 'linear-gradient(135deg, rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.5))',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  modal: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundImage: gradients.endModal,
    boxShadow: '0 25px 80px rgba(0, 0, 0, 0.3)',
  },
  header: { padding: 24, alignItems: 'center' },
  emoji: { fontSize: 48, marginBottom: 12 },
  title: { color: 'white', fontSize: 24, fontWeight: '700', textAlign: 'center', marginBottom: 8, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  completion: { color: 'white', opacity: 0.9, fontSize: 17, textAlign: 'center', marginBottom: 8 },
  rating: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    textAlign: 'center',
  },
  close: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: 'white', fontSize: 20 },
  content: { padding: 24, gap: 24 },
  sectionTitle: { fontSize: 20, fontWeight: '600', color: colors.text, marginBottom: 12 },
  statsGrid: { gap: 12 },
  statItem: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 123, 255, 0.1)',
    backgroundImage: gradients.endStat,
  },
  statLabel: { fontSize: 14, color: colors.muted, marginBottom: 4, fontWeight: '500' },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.timerBlue, fontFamily: monospace },
  historyList: { gap: 8 },
  historyItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.timerBlue,
    alignItems: 'center',
    gap: 4,
    backgroundImage: gradients.endHistory,
  },
  historyTime: { fontFamily: monospace, fontWeight: '600', color: colors.timerBlue, fontSize: 16 },
  historyAccuracy: { fontWeight: '600', color: colors.success },
  historyDate: { color: colors.muted, fontSize: 14 },
  actions: { gap: 12, marginTop: 16 },
});
