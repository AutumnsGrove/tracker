import type { Env } from '../env';
import { Gone, push, type Message, type Subscription } from './webpush';

// One stalled push service must not hold up the answer.
const timeout = 15_000;

export async function phones(env: Env): Promise<Subscription[]> {
  const rows = await env.DB.prepare(
    'SELECT endpoint, p256dh, auth FROM push_subscriptions ORDER BY created_at, endpoint',
  ).all<Subscription>();
  return rows.results;
}

export const forget = (env: Env, endpoint: string) =>
  env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(endpoint).run();

/** Sends to every phone at once. A phone that is gone is forgotten and does not count as a failure. */
export async function broadcast(env: Env, key: string, to: Subscription[], message: Message) {
  const signal = AbortSignal.timeout(timeout);
  const results = await Promise.all(
    to.map(async (phone) => {
      try {
        await push(key, phone, message, signal);
        return 'sent';
      } catch (err) {
        if (err instanceof Gone) {
          await forget(env, phone.endpoint);
          return 'gone';
        }
        console.error('send notification', err);
        return 'failed';
      }
    }),
  );
  return {
    sent: results.filter((r) => r === 'sent').length,
    failed: results.filter((r) => r === 'failed').length,
  };
}
