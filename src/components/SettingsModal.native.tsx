/**
 * Phone version of SettingsModal (picked by React Native's bundler). Same
 * props, same header, tabs and first-time setup flow as the web modal.
 *
 * Every tab but Chords works on the phone. The chord modes aren't registered
 * there yet (see noteTrainingModes.native.ts), so the Chords tab never shows.
 */
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SETTINGS_TABS, TRAINING_MODES, type SettingsTab } from '../constants';
import { modeRegistry } from '../game/ModeRegistry';
import { useSettings } from '../hooks/useSettings';
import AudioSettings from './settings/AudioSettings';
import NoteRangeSettings from './settings/NoteRangeSettings';
import TimingSettings from './settings/TimingSettings';
import { colors, gradients, MIN_TAP } from '../native/theme';
import type { ModeType } from '../types/game';

interface SettingsModalProps {
  onRestartGame?: () => void;
}

const TABS = [
  { id: SETTINGS_TABS.MODES, label: 'Modes', icon: '🎮', supportedModes: [TRAINING_MODES.EAR_TRAINING, TRAINING_MODES.NOTE_TRAINING] },
  { id: SETTINGS_TABS.NOTES, label: 'Note Range', icon: '🎵', supportedModes: [TRAINING_MODES.EAR_TRAINING] },
  { id: SETTINGS_TABS.CHORDS, label: 'Chords', icon: '🎹', supportedModes: [TRAINING_MODES.NOTE_TRAINING] },
  { id: SETTINGS_TABS.TIMING, label: 'Timing', icon: '⏱️', supportedModes: [TRAINING_MODES.EAR_TRAINING, TRAINING_MODES.NOTE_TRAINING] },
  { id: SETTINGS_TABS.AUDIO, label: 'Audio', icon: '🔊', supportedModes: [TRAINING_MODES.EAR_TRAINING, TRAINING_MODES.NOTE_TRAINING] },
] as const;

export default function SettingsModal({ onRestartGame }: SettingsModalProps) {
  const { isSettingsOpen, closeSettings, isFirstTimeSetup, defaultTab, pendingSettings } = useSettings();
  const [chosenTab, setChosenTab] = useState<SettingsTab>(SETTINGS_TABS.MODES);
  const tabs = TABS.filter((tab) => (tab.supportedModes as readonly string[]).includes(pendingSettings.trainingType));
  // A tab the current training type doesn't offer falls back to the first one, as on the web.
  const activeTab = tabs.some((tab) => tab.id === chosenTab) ? chosenTab : (tabs[0]?.id ?? SETTINGS_TABS.MODES);

  useEffect(() => {
    if (isSettingsOpen && defaultTab) setChosenTab(defaultTab as SettingsTab);
  }, [isSettingsOpen, defaultTab]);

  return (
    <Modal
      visible={isSettingsOpen}
      transparent
      animationType="fade"
      onRequestClose={closeSettings}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={closeSettings} accessibilityLabel="Close Settings">
        {/* Swallow taps on the modal itself so they don't reach the backdrop. */}
        <Pressable style={styles.modal} onPress={() => {}} accessible={false}>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {isFirstTimeSetup ? 'Welcome to Practice Mode!' : 'Settings'}
            </Text>
            {!isFirstTimeSetup && (
              <Pressable accessibilityRole="button" accessibilityLabel="Close Settings" onPress={closeSettings} style={styles.close}>
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.tabs} accessibilityRole="tablist">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setChosenTab(tab.id)}
                  style={[styles.tab, active && styles.tabActive]}
                >
                  <Text style={styles.tabIcon}>{tab.icon}</Text>
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>{tab.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            <TabContent tab={activeTab} onRestartGame={onRestartGame} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function TabContent({ tab, onRestartGame }: { tab: SettingsTab; onRestartGame?: () => void }) {
  switch (tab) {
    case SETTINGS_TABS.MODES:
      return <ModesTab onRestartGame={onRestartGame} />;
    case SETTINGS_TABS.NOTES:
      return <NoteRangeSettings />;
    case SETTINGS_TABS.TIMING:
      return <TimingSettings />;
    case SETTINGS_TABS.AUDIO:
      return <AudioSettings />;
    default:
      return <Text style={styles.notYet}>This tab isn’t on the phone yet.</Text>;
  }
}

/** The phone version of ModeSelector. */
function ModesTab({ onRestartGame }: { onRestartGame?: () => void }) {
  const {
    pendingSettings,
    updateModeSettings,
    updateTrainingType,
    isFirstTimeSetup,
    hasCompletedModeSetup,
    completeModeSetup,
    commitPendingSettings,
  } = useSettings();
  const selectedMode = pendingSettings.modes.selectedMode;
  // The mode's own options. Each mode registers its web settings component, and
  // the phone bundler swaps in the .native twin next to it.
  const ModeOptions = selectedMode ? modeRegistry.get(selectedMode)?.settingsComponent : undefined;

  const selectMode = (mode: ModeType) => {
    updateModeSettings({ selectedMode: mode });
    const metadata = modeRegistry.get(mode);
    if (metadata) updateTrainingType(metadata.type);
  };

  const beginPractice = () => {
    commitPendingSettings();
    completeModeSetup();
  };

  const restartGame = () => {
    if (!hasCompletedModeSetup) completeModeSetup();
    onRestartGame?.();
  };

  return (
    <View>
      {isFirstTimeSetup && (
        <View style={styles.firstTimeHeader}>
          <Text style={styles.firstTimeTitle}>Choose Your Practice Mode</Text>
          <Text style={styles.firstTimeText}>Select how you want to challenge yourself during practice sessions.</Text>
        </View>
      )}

      <View style={styles.modeGrid} accessibilityRole="radiogroup">
        {modeRegistry.getAll().map(({ id, icon, title, description }) => {
          const selected = selectedMode === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => selectMode(id)}
              style={[styles.modeCard, selected && styles.modeCardSelected]}
            >
              <Text style={styles.modeIcon}>{icon}</Text>
              <View style={styles.modeContent}>
                <Text style={styles.modeTitle}>{title}</Text>
                <Text style={styles.modeDescription}>{description}</Text>
              </View>
              {selected && (
                <View style={styles.selectedIndicator}>
                  <Text style={styles.selectedIndicatorText}>✓</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {ModeOptions && (
        <View style={styles.modeOptions}>
          <ModeOptions />
        </View>
      )}

      {isFirstTimeSetup ? (
        <View style={styles.firstTimeActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !selectedMode }}
            disabled={!selectedMode}
            onPress={beginPractice}
            style={({ pressed }) => [styles.beginButton, pressed && styles.pressed]}
          >
            <Text style={styles.beginButtonText}>BEGIN PRACTICE</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.restartSection}>
          <Text style={styles.restartTitle}>Game Controls</Text>
          <Text style={styles.restartText}>Use these controls to manage your current practice session.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={restartGame}
            style={({ pressed }) => [styles.restartButton, pressed && styles.pressed]}
          >
            <Text style={styles.restartButtonText}>🔄 Restart Current Session</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

// Settings.css
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, flexShrink: 1 },
  close: { minWidth: MIN_TAP, minHeight: MIN_TAP, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 22, color: '#666' },
  tabs: { flexDirection: 'row', backgroundColor: '#f8f9fa', borderBottomWidth: 2, borderBottomColor: '#e0e0e0' },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    minHeight: MIN_TAP,
  },
  tabActive: { backgroundColor: 'white', borderBottomColor: colors.brand },
  tabIcon: { fontSize: 18 },
  tabLabel: { fontSize: 11, color: '#666' },
  tabLabelActive: { color: colors.brand, fontWeight: '600' },
  content: { padding: 16 },
  notYet: { fontSize: 15, color: colors.muted, fontStyle: 'italic', textAlign: 'center', paddingVertical: 32 },
  firstTimeHeader: { backgroundImage: gradients.app, padding: 20, borderRadius: 8, marginBottom: 8 },
  firstTimeTitle: { color: 'white', fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  firstTimeText: { color: 'white', opacity: 0.9, fontSize: 15, textAlign: 'center' },
  modeGrid: { gap: 16, marginVertical: 16 },
  modeOptions: { marginTop: 8, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#e0e0e0' },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    backgroundImage: gradients.modeCard,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
  },
  modeCardSelected: {
    borderColor: colors.brand,
    backgroundImage: gradients.modeCardSelected,
    boxShadow: '0 4px 16px rgba(102, 126, 234, 0.3)',
  },
  modeIcon: { fontSize: 36, minWidth: 52, textAlign: 'center', marginRight: 12 },
  modeContent: { flex: 1, paddingRight: 20 },
  modeTitle: { fontSize: 20, fontWeight: '700', color: colors.heading, marginBottom: 6 },
  modeDescription: { fontSize: 15, color: colors.muted, lineHeight: 21 },
  selectedIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: gradients.success,
    boxShadow: '0 2px 8px rgba(40, 167, 69, 0.3)',
  },
  selectedIndicatorText: { color: 'white', fontSize: 14, fontWeight: '700' },
  firstTimeActions: { marginTop: 24, paddingTop: 24, borderTopWidth: 1, borderTopColor: '#e0e0e0', alignItems: 'center' },
  beginButton: {
    backgroundImage: gradients.app,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 8,
    minHeight: MIN_TAP,
    justifyContent: 'center',
  },
  beginButtonText: { color: 'white', fontSize: 17, fontWeight: '600', letterSpacing: 0.5 },
  restartSection: {
    marginTop: 24,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundImage: 'linear-gradient(135deg, #fff5f5 0%, #ffeaea 100%)',
  },
  restartTitle: { color: '#dc2626', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  restartText: { color: '#7f1d1d', marginBottom: 16 },
  restartButton: {
    backgroundColor: colors.secondaryButton,
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 20,
    minHeight: MIN_TAP,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restartButtonText: { color: 'white', fontSize: 16 },
  pressed: { opacity: 0.85 },
});
