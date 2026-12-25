/**
 * Explored in Chrome, 2026-12-25: on first load, with no interaction, the app
 * was stuck in an infinite render loop (~95 "Maximum update depth exceeded"
 * errors per second) — invisible in the UI and in the jsdom suite.
 * Cause: NoteIdentification reported sandbox stats to App every render and
 * App always stored a fresh object. Fixed in App.handleSandboxStatsUpdate.
 */
import { test, expect } from '../fixtures';

test('(a) the app sits idle without logging errors', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Start Practice' })).toBeVisible();
  // Give a render loop time to show itself. consoleGuard fails the test on any error.
  await page.waitForTimeout(5000);
});
