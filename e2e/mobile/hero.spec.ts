import { expect, test } from '@playwright/test';
import { holdAt, open, pitchFitsItsStop, runLength, snapping, stage, tintOpacity } from '../shared/hero';

pitchFitsItsStop();

// A first visit on a slow connection. Safari runs module scripts without
// waiting for stylesheets, and the scene measures the page as it starts. The
// build inlines the CSS, so this only bites if it is ever linked again.
test('the scene works when the stylesheets arrive late', async ({ page }) => {
  await page.route('**/*.css', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await open(page);
  await expect.poll(() => stage(page)).toBe('photo');
  await expect.poll(() => snapping(page)).toBe(true);
  await holdAt(page, await runLength(page));
  await expect.poll(() => stage(page)).toBe('pitch');
  await expect.poll(() => tintOpacity(page)).toBe(1);
});
