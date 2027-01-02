import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { send, useEmptyLogbook } from '../client';
import { pushService, subscription, subscriptions, vapid } from './phone';

useEmptyLogbook();
beforeEach(async () => {
  await env.DB.prepare('DELETE FROM push_subscriptions').run();
  env.LOGBOOK_VAPID_KEY = (await vapid).secret;
});
afterEach(() => {
  delete env.LOGBOOK_VAPID_KEY;
  vi.restoreAllMocks();
});

const subscribe = (body: unknown, status = 201) => send('POST', '/api/push/subscribe', body, status);

describe('notifications', () => {
  it('gives the key the phone subscribes with', async () => {
    expect(await send('GET', '/api/push', undefined, 200)).toStrictEqual({
      enabled: true,
      public_key: (await vapid).public,
    });
  });

  it('says so when no key is set', async () => {
    delete env.LOGBOOK_VAPID_KEY;
    expect(await send('GET', '/api/push', undefined, 200)).toStrictEqual({ enabled: false });
    const why = 'Notifications are not set up on this install.\n';
    expect(await send('POST', '/api/push/subscribe', {}, 503)).toBe(why);
    expect(await send('POST', '/api/push/test', {}, 503)).toBe(why);
  });

  it('keeps one subscription per phone and forgets it', async () => {
    const phone = await subscription('https://push.example.test/one');
    expect(await subscribe(phone)).toStrictEqual({ subscribed: true });
    const again = await subscription(phone.endpoint);
    await subscribe(again);
    expect(await subscriptions()).toStrictEqual([{ endpoint: phone.endpoint, ...again.keys }]);
    const forget = () =>
      send('POST', '/api/push/unsubscribe', { endpoint: phone.endpoint }, 200);
    expect(await forget()).toStrictEqual({ subscribed: false });
    expect(await subscriptions()).toStrictEqual([]);
    await forget();
  });

  it('refuses what is not a subscription', async () => {
    const good = await subscription('https://push.example.test/two');
    const bad = [
      {},
      { ...good, endpoint: 'http://push.example.test/x' },
      { ...good, endpoint: 'https://someone:secret@push.example.test/x' },
      { ...good, endpoint: `https://push.example.test/${'a'.repeat(3000)}` },
      { ...good, keys: { ...good.keys, p256dh: 'AAAA' } },
      { ...good, keys: { ...good.keys, auth: 'AAAA' } },
      { ...good, keys: { ...good.keys, extra: 'x' } },
      { ...good, keys: 'none' },
    ];
    for (const body of bad) {
      expect(await subscribe(body, 400)).toMatch(/not a notification subscription|not the expected JSON/);
    }
    await subscribe({ ...good, extra: 1 }, 400);
    expect(await send('POST', '/api/push/unsubscribe', {}, 400)).toBe(
      'Say which subscription to forget.\n',
    );
    expect(await subscriptions()).toStrictEqual([]);
  });

  it('sends an encrypted test to every phone', async () => {
    await subscribe(await subscription('https://push.example.test/a'));
    await subscribe(await subscription('https://push.example.test/b'));
    const sent = pushService();
    expect(await send('POST', '/api/push/test', undefined, 200)).toStrictEqual({ sent: 2 });
    expect(sent.map((r) => r.url).sort()).toStrictEqual([
      'https://push.example.test/a',
      'https://push.example.test/b',
    ]);
    const request = sent[0]!;
    expect(request.method).toBe('POST');
    expect(request.headers.get('Content-Encoding')).toBe('aes128gcm');
    expect(request.headers.get('TTL')).toBe('86400');
    expect(request.headers.get('Authorization')).toMatch(
      new RegExp(`^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=${(await vapid).public}$`),
    );
    expect(await request.text()).not.toContain('Notifications are working');
  });

  it.each([404, 410])('forgets a phone the service says is gone (%d)', async (status) => {
    await subscribe(await subscription('https://push.example.test/gone'));
    pushService({ 'https://push.example.test/gone': status });
    expect(await send('POST', '/api/push/test', undefined, 200)).toStrictEqual({ sent: 0 });
    expect(await subscriptions()).toStrictEqual([]);
  });

  it('says when no phone could be reached, and keeps them', async () => {
    await subscribe(await subscription('https://push.example.test/down'));
    await subscribe(await subscription('https://push.example.test/off'));
    pushService({
      'https://push.example.test/down': 500,
      'https://push.example.test/off': new Error('no route'),
    });
    expect(await send('POST', '/api/push/test', undefined, 502)).toBe(
      'Could not reach the push service.\n',
    );
    expect(await subscriptions()).toHaveLength(2);
  });
});
