// Gives the phone a synchronous `localStorage`, backed by SQLite, before any
// code that saves settings, history or presets runs. No-op on the web.
import 'expo-sqlite/localStorage/install';
// Registers the practice modes, as src/main.tsx does for the web app.
import '../game/modes';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PresetProvider } from '../contexts/PresetContext';
import { SettingsProvider } from '../contexts/SettingsContext';
import { colors } from '../native/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <PresetProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.brand } }}>
            <Stack.Screen name="index" options={{ title: 'Ear Trainer' }} />
          </Stack>
        </PresetProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
