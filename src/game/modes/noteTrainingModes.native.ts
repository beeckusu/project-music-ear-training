/**
 * Phone build: the chord-training modes aren't registered yet. Their screens
 * are still web-only (they pull in the web chart library), so React Native's
 * bundler picks this empty file over noteTrainingModes.ts until they're ported.
 */
export {};
