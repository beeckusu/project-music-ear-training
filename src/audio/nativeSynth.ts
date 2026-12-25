import { AudioContext, AudioManager } from 'react-native-audio-api';

import { Synth } from './synth';

/**
 * The synth for the Expo app. On a phone `react-native-audio-api` supplies
 * the audio context natively; in the Expo web build the same import resolves
 * to the browser's own Web Audio.
 */
export const synth = new Synth(() => {
  // iOS: the "playback" session keeps sound on when the ring/silent switch is
  // set to silent, as a music app should. Ignored on Android and the web.
  AudioManager.setSystemOptions({ ios: { category: 'playback' } });
  return new AudioContext();
});
