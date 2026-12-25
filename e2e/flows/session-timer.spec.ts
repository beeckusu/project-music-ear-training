/**
 * Explored in Chrome, 2026-12-25. Real time, no fake timers: these are the
 * behaviours the jsdom suite can't see.
 *
 * - The Sandbox countdown ticked 5 → 0 and ended the session.
 * - Rush counted up once a second; Pause froze it (00:12 held for 2s);
 *   Resume continued 12 → 13 → 14 with no jump.
 * - The end screen showed "Session Duration 0:00" after a 5-second session,
 *   because Sandbox's timer value is time *remaining*. Fixed in
 *   GameOrchestrator's fallback stats; now shows 0:05.
 */
import { test, expect, QUICK_SESSION, startSession, readTimer, sampleTimer } from '../fixtures';

test('(b) the Sandbox countdown ticks down once a second and ends the session', async ({ page, seedSettings }) => {
  await seedSettings(QUICK_SESSION);
  await page.goto('/');
  await startSession(page);

  const samples = await sampleTimer(page, 6500);

  // Never goes up while counting down.
  for (let i = 1; i < samples.length; i++) {
    expect(samples[i], `samples: ${samples.join(',')}`).toBeLessThanOrEqual(samples[i - 1]);
  }
  // Actually ticks — sees most of 5,4,3,2,1,0 rather than freezing or jumping.
  expect(new Set(samples).size, `samples: ${samples.join(',')}`).toBeGreaterThanOrEqual(4);
  expect(samples.at(-1)).toBe(0);
  await expect(page.getByText('Practice Complete!').first()).toBeVisible();
});

test('(c) the end screen shows the time actually played', async ({ page, seedSettings }) => {
  await seedSettings(QUICK_SESSION);
  await page.goto('/');
  await startSession(page);

  await expect(page.getByText('Practice Complete!').first()).toBeVisible({ timeout: 10_000 });
  const durationCard = page.getByText('Session Duration', { exact: true }).locator('..');
  await expect(durationCard).toContainText(/0:0[45]/);
});

test('(e) Pause freezes the session timer and Resume continues it without a jump', async ({ page, seedSettings }) => {
  // Rush counts up from 0 with no session limit, so the timer won't end mid-test.
  await seedSettings({ modes: { selectedMode: 'rush' } });
  await page.goto('/');
  await startSession(page);

  await expect.poll(() => readTimer(page), { timeout: 5000 }).toBeGreaterThanOrEqual(2);

  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  const atPause = await readTimer(page);
  const whilePaused = await sampleTimer(page, 2000);
  expect(whilePaused.every((t) => t === atPause), `paused at ${atPause}: ${whilePaused.join(',')}`).toBe(true);

  await page.getByRole('button', { name: 'Resume' }).click();
  await page.waitForTimeout(2500);
  const afterResume = await readTimer(page);
  // Continued from where it stopped: +2 or +3 after 2.5s, not reset and not jumped.
  expect(afterResume - atPause).toBeGreaterThanOrEqual(2);
  expect(afterResume - atPause).toBeLessThanOrEqual(3);
});
