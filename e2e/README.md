# End-to-end tests

Playwright specs that drive the real app in a real browser, in real time.
They exist for behaviour the jsdom/Vitest suite can't see: timers that don't
tick, render loops, CSS that resolves to the wrong colour, flows that need
two clicks instead of one.

```bash
npm run test:e2e          # headless
npm run test:e2e:headed   # watch it click through
```

First-time setup: `npm install && npx playwright install chromium`.

## How specs get written: explore, approve, pin

1. **Explore.** An agent with Claude in Chrome clicks through the change (or
   an existing flow) on the preview, and pitches the behaviours worth keeping,
   with a screenshot of each step and anything that looked wrong.
2. **Approve.** You decide which behaviours are intended and should become tests.
   Bugs are fixed first, or pinned as `test.fixme` with a note.
3. **Pin.** Each approved behaviour becomes a spec in `e2e/flows/`, finding
   elements by role and visible text, the way a user would. The header comment
   says what was observed, and when.
4. **Prove it can fail.** Break the behaviour on purpose and watch the spec go
   red before trusting it.

## Fixtures (`fixtures.ts`)

- **`consoleGuard`** (automatic): any `console.error` or uncaught exception
  fails the test. If something is genuinely environmental, add it to
  `IGNORED_CONSOLE_ERRORS` with a comment saying why.
- **`seedSettings(partial)`**: saves settings before the app loads, as a
  returning user would have them. The app merges them over its defaults.
- **`QUICK_SESSION`**: use it when a spec isn't about gameplay. It's a Sandbox
  session that ends after 5 seconds, so a spec about the end screen, history
  or anything downstream doesn't have to play a game first:
  `await seedSettings(QUICK_SESSION)`.
- **`startSession`, `readTimer`, `sampleTimer`**: start a session like a user
  does, and read or sample the session timer in real time. Assert on how it
  moves, not just where it ends up.
