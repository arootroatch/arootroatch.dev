import type { APIContext } from 'astro';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { POST } from '../src/pages/api/contact';

/*
 * The server side of the contact form. hCaptcha and Resend are stand-ins, so
 * nothing here reaches the network or sends an email.
 */

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

const verify = vi.fn<typeof fetch>();
const captchaAnswers = (success: boolean) => verify.mockImplementation(async () => Response.json({ success }));

beforeEach(() => {
  vi.stubGlobal('fetch', verify);
  captchaAnswers(true);
  send.mockResolvedValue({ data: { id: '1' }, error: null });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const VALID = {
  'h-captcha-response': 'a-token',
  senderName: 'Jane Smith',
  senderEmail: 'jane@example.com',
  message: 'I need a booking system',
};

/** Posts the form as the page does, and returns the status and the JSON. */
const post = async (changes: Record<string, string> = {}, host = 'www.arootroatch.dev') => {
  const body = new FormData();
  for (const [name, value] of Object.entries({ ...VALID, ...changes })) body.append(name, value);
  const request = new Request(`https://${host}/api/contact`, { method: 'POST', body, headers: { host } });
  const response = await POST({ request } as APIContext);
  return { status: response.status, body: await response.json() };
};

test('emails a valid message to Alex, with replies going to the sender', async () => {
  expect(await post()).toEqual({ status: 200, body: { ok: true } });
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: 'arootroatch@gmail.com',
      replyTo: 'jane@example.com',
      subject: 'Message from contact form: Jane Smith',
      text: expect.stringContaining('I need a booking system'),
      html: expect.stringContaining('I need a booking system'),
    }),
  );
});

test('checks the captcha token with hCaptcha', async () => {
  await post();
  const [url, options] = verify.mock.calls[0]!;
  expect(url).toBe('https://hcaptcha.com/siteverify');
  expect(Object.fromEntries(options!.body as URLSearchParams)).toEqual({
    response: 'a-token',
    secret: 'test-captcha-secret',
  });
});

test('sends nothing without a captcha token', async () => {
  expect(await post({ 'h-captcha-response': '' })).toEqual({
    status: 400,
    body: { error: 'Please complete the captcha.' },
  });
  expect(verify).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});

test('sends nothing when hCaptcha rejects the token', async () => {
  captchaAnswers(false);
  expect((await post()).status).toBe(400);
  expect(send).not.toHaveBeenCalled();
});

test('sends nothing when hCaptcha cannot be reached', async () => {
  verify.mockRejectedValue(new Error('network down'));
  expect((await post()).status).toBe(502);
  expect(send).not.toHaveBeenCalled();
});

test.each([
  ['a missing name', { senderName: '' }],
  ['a name of only spaces', { senderName: '   ' }],
  ['a name that is too long', { senderName: 'a'.repeat(201) }],
  ['a missing email', { senderEmail: '' }],
  ['an email that is too long', { senderEmail: 'a'.repeat(501) }],
  ['a missing message', { message: '' }],
  ['a message that is too long', { message: 'a'.repeat(5001) }],
])('refuses %s', async (_what, changes) => {
  expect((await post(changes)).status).toBe(400);
  expect(send).not.toHaveBeenCalled();
});

test('escapes HTML typed into any field', async () => {
  const typed = '<b>"hi" & \'bye\'</b>';
  await post({ message: typed, senderName: typed, senderEmail: typed });
  const { html } = send.mock.calls[0]![0];
  expect(html).not.toContain('<b>');
  expect(html.split('&lt;b&gt;&quot;hi&quot; &amp; &#39;bye&#39;&lt;/b&gt;')).toHaveLength(4);
});

test.each([
  ['reports an error', () => send.mockResolvedValue({ data: null, error: { message: 'Quota reached' } })],
  ['throws', () => send.mockRejectedValue(new Error('Quota reached'))],
])('tells the visitor when Resend %s', async (_how, fail) => {
  fail();
  expect(await post()).toEqual({ status: 502, body: { error: 'Quota reached' } });
});

test('marks messages sent from staging', async () => {
  await post({}, 'staging.arootroatch.dev');
  expect(send.mock.calls[0]![0].subject).toBe('[Staging] Message from contact form: Jane Smith');
});
