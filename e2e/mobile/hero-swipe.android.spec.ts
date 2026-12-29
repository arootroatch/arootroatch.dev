import { expect, test } from '@playwright/test';
import { stage, runLength, expectAt, open, expectSettledConsistently } from '../shared/hero';
import { swipe } from './swipe';

/*
 * Dragging the opening scene with a finger. Android only: swipe() drives
 * Chromium directly, and Playwright has no real drag for Safari's engine.
 */

test('a short drag that springs back leaves the photo showing', async ({ page }) => {
  await open(page);
  const run = await runLength(page);
  await swipe(page, { x: 200, y: 600 }, -Math.round(run * 0.35));
  await expectSettledConsistently(page);
});

test('a long drag lands on the pitch, and a short drag back up stays there', async ({ page }) => {
  await open(page);
  const run = await runLength(page);
  await swipe(page, { x: 200, y: 650 }, -Math.round(run * 0.75));
  await expectAt(page, run);
  await expect.poll(() => stage(page)).toBe('pitch');
  await swipe(page, { x: 200, y: 200 }, Math.round(run * 0.35));
  await expectSettledConsistently(page);
});
