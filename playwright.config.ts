import { defineConfig, devices } from '@playwright/test';

// Not 4321, so `npm run dev` can keep running during the tests.
const PORT = 4322;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
  // Each suite holds only what is worth checking there. A test that both need
  // lives in e2e/shared as a function each suite calls.
  projects: [
    { name: 'desktop-chrome', testMatch: 'desktop/**/*.spec.ts', use: { ...devices['Desktop Chrome'] } },
    // Only the hero: scroll snapping differs between engines, the rest doesn't.
    { name: 'desktop-safari', testMatch: 'desktop/hero.spec.ts', use: { ...devices['Desktop Safari'] } },
    { name: 'android', testMatch: 'mobile/**/*.spec.ts', use: { ...devices['Pixel 7'] } },
    {
      name: 'iphone',
      testMatch: 'mobile/**/*.spec.ts',
      testIgnore: '**/*.android.spec.ts',
      use: { ...devices['iPhone 15'] },
    },
  ],
  webServer: {
    // --ignore-lock: Astro otherwise refuses to start beside a running `npm run dev`.
    command: `npx astro dev --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
