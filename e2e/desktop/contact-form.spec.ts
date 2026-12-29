import { expect, test, type Page } from '@playwright/test';

/*
 * Sending from the contact form. The captcha and the API are stand-ins, so
 * nothing here reaches hCaptcha or sends an email.
 */

const open = async (page: Page, captchaAnswer: string) => {
  await page.route('https://js.hcaptcha.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.hcaptcha = { reset() {} };
        document.querySelector('.h-captcha').innerHTML =
          '<textarea hidden name="h-captcha-response">${captchaAnswer}</textarea>';`,
    }),
  );
  await page.goto('/#contact');
  const form = page.locator('[data-contact-form]');
  await form.getByLabel('Your name').fill('Jane Smith');
  await form.getByLabel('Your email').fill('jane@example.com');
  await form.getByLabel(/trying to get done/).fill('Hello');
  await page.waitForFunction(() => 'hcaptcha' in window);
  return form;
};

test('asks for the captcha instead of sending without it', async ({ page }) => {
  let sent = 0;
  await page.route('**/api/contact', (route) => {
    sent++;
    return route.abort();
  });
  const form = await open(page, '');
  await form.getByRole('button').click();
  await expect(form.getByRole('status')).toHaveText('Please complete the captcha.');
  expect(sent).toBe(0);
});

test('sends once, then thanks the visitor in place of the form', async ({ page }) => {
  let sent = 0;
  let respond = () => {};
  const held = new Promise<void>((resolve) => (respond = resolve));
  await page.route('**/api/contact', async (route) => {
    sent++;
    await held;
    await route.fulfill({ json: { ok: true } });
  });
  const form = await open(page, 'answer');
  const button = form.getByRole('button');
  await button.click();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await button.click(); // an impatient second click
  respond();
  await expect(form.getByRole('heading', { name: 'Message sent.' })).toBeVisible();
  await expect(form).toContainText('jane@example.com');
  await expect(button).toBeHidden();
  expect(sent).toBe(1);
});
