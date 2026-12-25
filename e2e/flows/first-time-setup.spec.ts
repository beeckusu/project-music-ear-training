/**
 * Explored in Chrome, 2026-12-25: choosing Rush in first-time setup and
 * clicking "Begin Practice" closed setup but (1) didn't start the game — it
 * showed "Game paused" and needed a second Start Practice click — and (2)
 * ran Sandbox anyway, because the chosen settings were never applied.
 * Fixed in ModeSelector.handleBeginPractice and NoteIdentification.
 */
import { test, expect } from '../fixtures';

test('(d) the mode picked in first-time setup is the mode that starts', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start Practice' }).click();

  await expect(page.getByRole('heading', { name: 'Welcome to Practice Mode!' })).toBeVisible();
  await page.getByRole('heading', { name: 'Rush', exact: true }).click();
  await page.getByRole('button', { name: 'Begin Practice' }).click();

  // Starts straight away — no second Start Practice click.
  await expect(page.locator('.timer-time')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start Practice' })).toHaveCount(0);
  // And it's Rush: progress toward the note target, no Sandbox score tracker.
  await expect(page.getByText(/Progress: 0\/10 correct notes/)).toBeVisible();
  await expect(page.getByText('Target Notes:')).toHaveCount(0);
});
