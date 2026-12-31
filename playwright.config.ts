import { defineConfig, devices } from '@playwright/test';

// Not 4321, so `npm run dev` can keep running during the tests.
const PORT = 4322;
// Not 4323 either: `npm run cards` uses it.
export const DEV_PORT = 4324;

const SWIPES = 'desktop/hero-swipe.spec.ts';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
  // Each suite holds only what is worth checking there. A test that both need
  // lives in e2e/shared as a function each suite calls.
  projects: [
    {
      name: 'desktop-chrome',
      testMatch: 'desktop/**/*.spec.ts',
      testIgnore: SWIPES,
      use: { ...devices['Desktop Chrome'] },
    },
    // Only the hero: scroll snapping differs between engines, the rest doesn't.
    { name: 'desktop-safari', testMatch: 'desktop/hero.spec.ts', use: { ...devices['Desktop Safari'] } },
    { name: 'android', testMatch: 'mobile/**/*.spec.ts', use: { ...devices['Pixel 7'] } },
    {
      name: 'iphone',
      testMatch: 'mobile/**/*.spec.ts',
      testIgnore: '**/*.android.spec.ts',
      use: { ...devices['iPhone 15'] },
    },
    // Timed swipes need the machine to themselves: after all the rest, one
    // engine and one test at a time. If an earlier suite fails, these are
    // skipped; add --no-deps to run them alone.
    {
      name: 'swipes-chrome',
      testMatch: SWIPES,
      use: { ...devices['Desktop Chrome'] },
      workers: 1,
      dependencies: ['desktop-chrome', 'desktop-safari', 'android', 'iphone'],
    },
    {
      name: 'swipes-safari',
      testMatch: SWIPES,
      use: { ...devices['Desktop Safari'] },
      workers: 1,
      dependencies: ['swipes-chrome'],
    },
  ],
  webServer: [
    {
      // The built site, not `astro dev`: dev inlines the CSS, which hides bugs
      // that come from stylesheets arriving after the scripts.
      command: `npx astro build && node scripts/serve-build.mjs ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // Only for the business card at /print, which is never built.
      // --ignore-lock: Astro otherwise refuses to start beside a running `npm run dev`.
      command: `npx astro dev --port ${DEV_PORT} --ignore-lock`,
      url: `http://localhost:${DEV_PORT}/print`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
