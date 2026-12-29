import { expect, test, type Page } from '@playwright/test';

/*
 * The home page's opening scene: helpers for its tests, and the tests that
 * both the desktop and mobile suites run.
 */

export const stage = (page: Page) => page.locator('html').getAttribute('data-hero');
export const snapping = (page: Page) => page.evaluate(() => document.documentElement.hasAttribute('data-hero-snap'));
export const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
export const stageHeight = (page: Page) =>
  page.locator('.hero-stage').evaluate((el) => Math.round(el.getBoundingClientRect().height));
// Scroll distance from the photo stop to the pitch stop.
export const runLength = (page: Page) =>
  page.locator('.hero-stop-pitch').evaluate((el) => Math.round((el as HTMLElement).offsetTop));
export const captionOpacity = (page: Page) =>
  page.locator('.hero-name').evaluate((el) => Number(getComputedStyle(el).opacity));
export const tintOpacity = (page: Page) =>
  page.locator('.terrain-tint').evaluate((el) => Number(getComputedStyle(el).opacity));
// Counts transform transitions started on the caption, i.e. throws begun.
export const countThrows = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { throws: number };
    w.throws = 0;
    document.querySelector('.hero-name')!.addEventListener('transitionrun', (e) => {
      if ((e as TransitionEvent).propertyName === 'transform') w.throws++;
    });
  });
export const throws = (page: Page) => page.evaluate(() => (window as unknown as { throws: number }).throws);
// Holds the page anywhere, with snapping overridden, to inspect a moment mid-swipe.
export const holdAt = (page: Page, y: number) =>
  page.evaluate((top) => {
    document.documentElement.style.scrollSnapType = 'none';
    window.scrollTo({ top, behavior: 'instant' });
  }, y);
export const pitchOpacity = (page: Page) =>
  page.locator('.hero-pitch').evaluate((el) => Number(getComputedStyle(el).opacity));

// Within a pixel of a stop: fractional pixel ratios land a pixel either side.
export const expectAt = (page: Page, y: number) =>
  expect.poll(async () => Math.abs((await scrollY(page)) - y)).toBeLessThanOrEqual(1);

// A scroll gesture is what snapping responds to. Playwright's synthetic wheel
// snaps to whichever stop is nearest where it ends, so `fraction` of the gap
// between stops (the run to the pitch unless `gap` says otherwise) above 0.5
// moves on and below 0.5 springs back (in Chromium).
export const wheel = async (page: Page, fraction: number, gap?: number) => {
  await page.mouse.move(100, 300);
  await page.mouse.wheel(0, Math.round((gap ?? (await runLength(page))) * fraction));
};

export const open = async (page: Page, path = '/') => {
  await page.goto(path);
  await expect.poll(() => stage(page)).not.toBeNull();
};

// Whatever stop the page rests on, the scene must be showing that stop.
export const expectSettledConsistently = async (page: Page) => {
  const run = await runLength(page);
  let y = -1;
  await expect
    .poll(async () => {
      y = await scrollY(page);
      return Math.min(Math.abs(y), Math.abs(y - run));
    })
    .toBeLessThanOrEqual(1);
  await expect.poll(() => stage(page)).toBe(Math.abs(y) <= 1 ? 'photo' : 'pitch');
};

/** Depends on the screen's size, so every suite runs it. */
export const pitchFitsItsStop = () =>
  test('the whole pitch fits on its stop', async ({ page }) => {
    await open(page);
    // Held there rather than scrolled: phones have no wheel.
    await holdAt(page, await runLength(page));
    await expect.poll(() => stage(page)).toBe('pitch');
    await expect.poll(() => pitchOpacity(page)).toBe(1);
    const overflow = await page.evaluate(() => {
      const last = document.querySelector('.hero-pitch-inner')!.lastElementChild!;
      return Math.round(last.getBoundingClientRect().bottom - window.innerHeight);
    });
    expect(overflow).toBeLessThanOrEqual(0);
  });
