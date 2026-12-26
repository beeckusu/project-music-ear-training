import { StyleSheet } from 'react-native';

import { colors, gradients } from '../../native/theme';

/** Styles shared by the phone versions of the ear-training mode displays. */
export const modeStyles = StyleSheet.create({
  // NoteIdentification.css .timer-section
  timerSection: { alignItems: 'center', marginVertical: 12, gap: 12 },
  // NoteIdentification.css .unlimited-time-indicator
  unlimited: { alignItems: 'center', marginVertical: 12 },
  // SandboxModeDisplay.css .sandbox-stats-section
  sandboxSection: {
    gap: 16,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(116, 89, 255, 0.2)',
    backgroundImage: gradients.sandboxSection,
  },
  // SurvivalModeDisplay.css .survival-stats-section
  survivalSection: {
    gap: 16,
    marginVertical: 16,
    padding: 16,
    borderRadius: 12,
    backgroundImage: gradients.survivalSection,
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
  },
  centered: { alignItems: 'center' },
  secondaryText: { marginTop: 8, fontSize: 14, color: '#666666', textAlign: 'center' },
  textBase: { color: colors.text },
});

export const pillShadows = {
  rush: '0 4px 8px rgba(0, 123, 255, 0.3)',
  survival: '0 4px 8px rgba(220, 53, 69, 0.3)',
  unlimited: '0 4px 8px rgba(108, 117, 125, 0.3)',
} as const;
