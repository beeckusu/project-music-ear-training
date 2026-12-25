import { test as base, expect, type Page } from '@playwright/test';

/** localStorage key the app loads settings from (src/constants STORAGE_KEYS.APP_SETTINGS). */
const SETTINGS_KEY = 'music-practice-app-settings';

/** Console errors that are environmental, not app bugs. Keep this list short. */
const IGNORED_CONSOLE_ERRORS: RegExp[] = [];

/**
 * A settings preset that makes the game itself get out of the way: a Sandbox
 * session that ends after 5 seconds. Use it when a spec is about something
 * other than gameplay (the end screen, history, settings) and just needs a
 * session to have happened.
 */
export const QUICK_SESSION = {
  modes: { selectedMode: 'sandbox', sandbox: { sessionDuration: 5 / 60 } },
} as const;

type Fixtures = {
  /**
   * Save settings before the app loads, as a returning user would have them.
   * Partial: the app deep-merges this over its defaults.
   */
  seedSettings: (settings: Record<string, unknown>) => Promise<void>;
  /** Fails the test if the app logged any console error or threw. Auto-applied. */
  consoleGuard: void;
};

export const test = base.extend<Fixtures>({
  seedSettings: async ({ page }, use) => {
    await use(async (settings) => {
      await page.addInitScript(
        ([key, value]) => {
          // Only seed on first load, so a spec can reload to test persistence.
          if (!sessionStorage.getItem('__e2e_seeded')) {
            localStorage.setItem(key, value);
            sessionStorage.setItem('__e2e_seeded', '1');
          }
        },
        [SETTINGS_KEY, JSON.stringify(settings)] as const,
      );
    });
  },

  consoleGuard: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() !== 'error') return;
        const text = msg.text();
        if (IGNORED_CONSOLE_ERRORS.some((re) => re.test(text))) return;
        errors.push(text);
      });
      page.on('pageerror', (err) => errors.push(`Uncaught: ${err.message}`));
      await use();
      // De-duplicate: a render loop logs the same error hundreds of times.
      const unique = [...new Set(errors)];
      expect(unique, `console errors (${errors.length} total)`).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Start a practice session the way a user does: Start Practice, then — on a
 * fresh load, which always shows first-time setup — Begin Practice.
 */
export async function startSession(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Start Practice' }).click();
  const begin = page.getByRole('button', { name: 'Begin Practice' });
  if (await begin.isVisible().catch(() => false)) {
    await begin.click();
  }
  await expect(page.locator('.timer-time')).toBeVisible();
}

/** The session timer's value in seconds (it renders as MM:SS). */
export async function readTimer(page: Page): Promise<number> {
  const text = (await page.locator('.timer-time').textContent()) ?? '';
  const match = text.replace(/\s/g, '').match(/^(\d+):(\d{2})$/);
  if (!match) throw new Error(`Unexpected timer text: "${text}"`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Sample the timer every `everyMs` for `forMs`, in real time. */
export async function sampleTimer(page: Page, forMs: number, everyMs = 250): Promise<number[]> {
  const samples: number[] = [];
  const end = Date.now() + forMs;
  while (Date.now() < end) {
    samples.push(await readTimer(page));
    await page.waitForTimeout(everyMs);
  }
  return samples;
}
