import { Platform } from 'react-native';

/**
 * The web app's colours, gradients and type, for the phone versions of its
 * components. Each value is copied from the CSS file named beside it, so the
 * phone screens look like the web ones.
 */
export const colors = {
  brand: '#667eea', // App.css background gradient start
  brandDark: '#764ba2', // App.css background gradient end
  card: '#ffffff',
  text: '#333333',
  heading: '#2c3e50',
  muted: '#6c757d',
  subtle: '#f8f9fa',
  border: '#e9ecef',
  success: '#28a745',
  warning: '#ffc107',
  danger: '#dc3545',
  primaryButton: '#4CAF50', // NoteIdentification.css .primary-button
  secondaryButton: '#2196F3', // NoteIdentification.css .secondary-button
  disabledButton: '#cccccc',
  timerBlue: '#007bff', // TimerDigital.css
  picked: '#4CAF50', // PianoKeyboard.css .piano-key-highlighted
  whiteKey: '#ffffff',
  whiteKeyPressed: '#e0e0e0',
  blackKey: '#333333',
  blackKeyPressed: '#222222',
} as const;

/** CSS gradients; React Native 0.88 draws these through `backgroundImage`. */
export const gradients = {
  app: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  success: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
  rushPill: 'linear-gradient(135deg, #007bff 0%, #0056b3 100%)',
  survivalPill: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
  unlimitedPill: 'linear-gradient(135deg, #6c757d 0%, #495057 100%)',
  sandboxSection: 'linear-gradient(135deg, rgba(116, 89, 255, 0.1), rgba(142, 69, 255, 0.1))',
  survivalSection: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
  scoreProgress: 'linear-gradient(90deg, #FF6B6B 0%, #FFE66D 50%, #4ECDC4 100%)',
  healthGood: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
  healthWarning: 'linear-gradient(135deg, #ffc107 0%, #fd7e14 100%)',
  healthCritical: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
  modeCard: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)',
  modeCardSelected: 'linear-gradient(145deg, #f0f4ff 0%, #e8f0fe 100%)',
  endModal: 'linear-gradient(145deg, #ffffff, #f8f9fa)',
  endStat: 'linear-gradient(135deg, #f8f9fa, #e9ecef)',
  endHistory: 'linear-gradient(90deg, #f8f9fa, #ffffff)',
  actionPrimary: 'linear-gradient(135deg, #28a745, #20c997)',
  actionSecondary: 'linear-gradient(135deg, #007bff, #6f42c1)',
} as const;

/** The end-of-game header colour for each theme class a game mode reports (strategies/*GameEndModal.css). */
export const endHeaderGradients: Record<string, string> = {
  'sandbox-complete': 'linear-gradient(135deg, #6f42c1, #5a31a8)',
  'rush-complete': 'linear-gradient(135deg, #007bff, #0056b3)',
  'survival-victory': 'linear-gradient(135deg, #28a745, #20c997)',
  'survival-defeat': 'linear-gradient(135deg, #dc3545, #c82333)',
};
export const defaultEndHeaderGradient = 'linear-gradient(135deg, #007bff, #0056b3)';

/** The web app's 'Courier New', monospace. */
export const monospace = Platform.select({ android: 'monospace', default: 'Courier New' });

/** Apple and Google both ask for tap targets of at least 44 points. */
export const MIN_TAP = 44;
