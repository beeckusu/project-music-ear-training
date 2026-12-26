import { Platform } from 'react-native';
import { AudioContext, AudioManager } from 'react-native-audio-api';

import { Synth } from './synth';

/**
 * The synth for the Expo app. On a phone `react-native-audio-api` supplies
 * the audio context natively; in the browser (Expo web, and the Preview) the
 * same import resolves to the browser's own Web Audio.
 */
export const synth = new Synth(() => {
  // iOS: the "playback" session keeps sound on when the ring/silent switch is
  // set to silent, as a music app should. Ignored on Android and the web.
  AudioManager.setSystemOptions({ ios: { category: 'playback' } });
  return new AudioContext();
});

// Browsers only start audio inside a tap, click or key press, but the game
// first plays from inside its own async round start, which may run after the
// tap has ended. So on the web, start the audio from the first such event,
// and keep trying on later ones until the browser lets it run.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
  const unlock = () => {
    synth.unlock();
    if (synth.isRunning) {
      for (const gesture of GESTURES) document.removeEventListener(gesture, unlock, true);
    }
  };
  for (const gesture of GESTURES) document.addEventListener(gesture, unlock, true);
}
