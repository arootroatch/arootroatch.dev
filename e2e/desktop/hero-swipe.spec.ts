import { expect, test } from '@playwright/test';
import { stage, scrollY, stageHeight, runLength, expectAt, open, SWIPE, trackpad, swipeFromPhoto } from '../shared/hero';

/*
 * Trackpad swipes through the opening scene. Their wheel events must arrive
 * about a frame apart, which a busy machine can't manage, so the config runs
 * these one at a time once every other test is done.
 */

test('a trackpad swipe\'s trailing momentum stays on the pitch', async ({ page }) => {
  // macOS keeps sending fading wheel events for a second or so after a
  // swipe, long after the snap has stopped the page on the pitch.
  await open(page);
  const run = await runLength(page);
  // Short of the scene's end in total: past that the page is let go for good.
  await swipeFromPhoto(page, [run, ...SWIPE.slice(5)]);
  await page.waitForTimeout(600);
  await expectAt(page, run);
  await expect.poll(() => stage(page)).toBe('pitch');
});

test('a second toss right after landing on the pitch goes on down', async ({ page }) => {
  await swipeFromPhoto(page, SWIPE);
  const run = await runLength(page);
  const h = await stageHeight(page);
  await expectAt(page, run);
  // Tossed again before the first toss's momentum has died down.
  await trackpad(page, SWIPE);
  await page.waitForTimeout(600);
  expect(await scrollY(page)).toBeGreaterThan(run + 0.2 * h);
});
