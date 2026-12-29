import { expect, test } from '@playwright/test';

/*
 * Nothing may be wider than a phone's screen. The blog's audience tabs once
 * were, on phones under 380px, so the page slid sideways.
 */

const PAGES = ['/', '/tic-tac-toe', '/blog', '/blog/adding-clojurescript-to-a-clojure-speclj-project-part-1'];
const NARROWEST = 320;

for (const path of PAGES) {
  test(`${path} does not scroll sideways`, async ({ page }) => {
    const { width, height } = page.viewportSize()!;
    for (const w of [width, NARROWEST]) {
      await page.setViewportSize({ width: w, height });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const extra = await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      });
      expect.soft(extra, `pixels too wide on a ${w}px screen`).toBe(0);
    }
  });
}
