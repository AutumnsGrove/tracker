import { readFields } from '../body';
import { stamp } from '../clean';
import type { Env } from '../env';
import { installId } from '../ids';
import { invalid, Refused } from '../refused';
import { created, ok, type Route } from '../router';
import { broadcast, forget, phones } from './broadcast';
import { b64url, isSubscription, parseKey, type Message } from './webpush';

const testMessage: Message = {
  title: 'Logbook',
  body: 'Notifications are working.',
  url: '/',
  tag: 'logbook-test',
};

function key(env: Env): string {
  if (!env.LOGBOOK_VAPID_KEY) {
    throw new Refused(503, 'Notifications are not set up on this install.');
  }
  return env.LOGBOOK_VAPID_KEY;
}

const notASubscription = 'That is not a notification subscription.';

export const pushRoutes: Route[] = [
  [
    'GET',
    '/api/push',
    async ({ env }) => {
      if (!env.LOGBOOK_VAPID_KEY) return ok({ enabled: false });
      const { public: point } = await parseKey(env.LOGBOOK_VAPID_KEY, 'ECDSA');
      return ok({ enabled: true, public_key: b64url(point) });
    },
  ],
  [
    'POST',
    '/api/push/subscribe',
    async ({ env, request }) => {
      key(env);
      const f = await readFields(request, { endpoint: 'string', keys: 'object' });
      const { p256dh, auth, ...extra } = f.keys ?? {};
      const sub = { endpoint: f.endpoint, p256dh, auth };
      if (
        Object.keys(extra).length > 0 ||
        typeof sub.endpoint !== 'string' ||
        typeof p256dh !== 'string' ||
        typeof auth !== 'string' ||
        !(await isSubscription({ endpoint: sub.endpoint, p256dh, auth }))
      ) {
        throw invalid(notASubscription);
      }
      await env.DB.prepare(
        `INSERT INTO push_subscriptions (endpoint, p256dh, auth, origin, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)
         ON CONFLICT (endpoint) DO UPDATE SET
           p256dh = excluded.p256dh, auth = excluded.auth, updated_at = excluded.updated_at`,
      )
        .bind(sub.endpoint, p256dh, auth, await installId(env), stamp())
        .run();
      return created({ subscribed: true });
    },
  ],
  [
    'POST',
    '/api/push/unsubscribe',
    async ({ env, request }) => {
      const { endpoint } = await readFields(request, { endpoint: 'string' });
      if (!endpoint) throw invalid('Say which subscription to forget.');
      await forget(env, endpoint);
      return ok({ subscribed: false });
    },
  ],
  [
    'POST',
    '/api/push/test',
    async ({ env }) => {
      const { sent, failed } = await broadcast(env, key(env), await phones(env), testMessage);
      if (sent === 0 && failed > 0) throw new Refused(502, 'Could not reach the push service.');
      return ok({ sent });
    },
  ],
];
