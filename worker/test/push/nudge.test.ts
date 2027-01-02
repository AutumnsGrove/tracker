// The daily good-news notification: decision 54's rules, as internal/server/nudge.go has them.
import { env } from 'cloudflare:workers';
import wrangler from '../../wrangler.jsonc?raw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { crons } from '../../src/index';
import { nudge } from '../../src/push/nudge';
import { send, useEmptyLogbook } from '../client';
import { pushService, subscription, subscriptions, vapid } from './phone';

useEmptyLogbook();

const phone = 'https://push.example.test/phone';
let sent: Request[] = [];

beforeEach(async () => {
  await env.DB.prepare('DELETE FROM push_subscriptions').run();
  env.LOGBOOK_VAPID_KEY = (await vapid).secret;
  sent = pushService();
});
afterEach(() => {
  delete env.LOGBOOK_VAPID_KEY;
  vi.restoreAllMocks();
});

async function set(change: object = {}) {
  const now = await send('GET', '/api/settings', undefined, 200);
  await send(
    'PUT',
    '/api/settings',
    { ...now, reminders: true, timezone: 'America/New_York', ...change },
    200,
  );
}
const turnOn = async () => send('POST', '/api/push/subscribe', await subscription(phone), 201);
const done = (day: string) =>
  env.DB.batch([
    env.DB.prepare(
      "INSERT INTO habits (id, title, per_week, origin, created_at, updated_at) VALUES ('h', 'Stretch', 5, 'o', '', '') ON CONFLICT DO NOTHING",
    ),
    env.DB.prepare(
      "INSERT INTO habit_checks (habit_id, day, origin, created_at) VALUES ('h', ?, 'o', '')",
    ).bind(day),
  ]);
// Wednesday 8 January 2031 in New York, five hours behind UTC.
const at = (clock: string, day = '2031-01-08') => new Date(`${day}T${clock}:00-05:00`);

describe('the daily notification', () => {
  beforeEach(async () => {
    await set();
    await turnOn();
  });

  it('says what got done this week, once, from 17:00 where the phone is', async () => {
    await done('2031-01-08');
    expect(await nudge(env, at('16:59'))).toBe(0);
    expect(await nudge(env, at('17:00'))).toBe(1);
    expect(sent).toHaveLength(1);
    expect(await nudge(env, at('19:00'))).toBe(0);
    await done('2031-01-09');
    expect(await nudge(env, at('17:00', '2031-01-09'))).toBe(1);
  });

  it('says nothing after a week with nothing done', async () => {
    // Last Sunday belongs to the week before.
    await done('2031-01-05');
    expect(await nudge(env, at('18:00'))).toBe(0);
    await done('2031-01-06');
    expect(await nudge(env, at('18:00'))).toBe(1);
  });

  it('counts to-dos from Monday midnight in the phone’s zone', async () => {
    const finished = (id: string, when: Date) =>
      env.DB.prepare(
        'INSERT INTO todos (id, title, origin, created_at, updated_at, done_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
        .bind(id, 'x', 'o', '', '', when.toISOString().replace('Z', '000000Z'))
        .run();
    await finished('sunday', at('23:59', '2031-01-05'));
    expect(await nudge(env, at('18:00'))).toBe(0);
    await finished('monday', at('00:00', '2031-01-06'));
    expect(await nudge(env, at('18:00'))).toBe(1);
  });

  it('waits out quiet hours, past midnight too', async () => {
    await done('2031-01-08');
    await set({ quiet_from: '17:30', quiet_to: '08:00' });
    expect(await nudge(env, at('18:00'))).toBe(0);
    await set({ quiet_from: '12:00', quiet_to: '20:00' });
    expect(await nudge(env, at('18:00'))).toBe(0);
    expect(await nudge(env, at('20:00'))).toBe(1);
  });

  it('is off until turned on', async () => {
    await done('2031-01-08');
    await set({ reminders: false });
    expect(await nudge(env, at('18:00'))).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it('does not use up the day when there is no phone or no key', async () => {
    await done('2031-01-08');
    delete env.LOGBOOK_VAPID_KEY;
    expect(await nudge(env, at('18:00'))).toBe(0);
    env.LOGBOOK_VAPID_KEY = (await vapid).secret;
    await env.DB.prepare('DELETE FROM push_subscriptions').run();
    expect(await nudge(env, at('18:00'))).toBe(0);
    await turnOn();
    expect(await nudge(env, at('18:00'))).toBe(1);
  });

  it('forgets a phone that is gone', async () => {
    await done('2031-01-08');
    vi.restoreAllMocks();
    pushService({ [phone]: 410 });
    expect(await nudge(env, at('18:00'))).toBe(0);
    expect(await subscriptions()).toStrictEqual([]);
  });

  it('runs from its own cron trigger', async () => {
    await done('2031-01-08');
    const run = (cron: string) =>
      worker.scheduled!({ cron, scheduledTime: at('18:00').getTime() } as ScheduledController, env);
    await run(crons.nudge);
    expect(sent).toHaveLength(1);
    await expect(run('0 0 * * *')).rejects.toThrow('0 0 * * *');
  });

  it('has both triggers in wrangler.jsonc', () => {
    for (const cron of Object.values(crons)) expect(wrangler).toContain(`"${cron}"`);
  });
});
