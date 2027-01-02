// Everything under /api. Only /api/login is open: the rest needs a live session (decision 63).
import { backupRoutes } from './backup';
import { absentRoutes } from './data/absent';
import { goalRoutes } from './data/goals';
import { journalRoutes } from './data/journal';
import { kindRoutes } from './data/kinds';
import { todoRoutes } from './data/todos';
import type { Env } from './env';
import { login } from './login';
import { pushRoutes } from './push/routes';
import { notAllowed, plain, reads, withHeaders } from './reply';
import { route, type Route } from './router';
import { clearedCookie, endSession, session } from './session';

/** Host and port, as in internal/server: another port is another app. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === new URL(request.url).host;
}

const signedInRoutes = (key: string): Route[] => [
  ['GET', '/api/me', async () => Response.json({ signed_in: true })],
  [
    'POST',
    '/api/logout',
    async ({ env }) => {
      await endSession(env, key);
      return withHeaders(new Response(null, { status: 204 }), { 'Set-Cookie': clearedCookie });
    },
  ],
  ...todoRoutes,
  ...kindRoutes,
  ...goalRoutes,
  ...journalRoutes,
  ...backupRoutes,
  ...pushRoutes,
  ...absentRoutes,
];

export async function api(request: Request, env: Env, now: Date): Promise<Response> {
  const { pathname } = new URL(request.url);
  const { method } = request;
  if (!reads(method) && method !== 'OPTIONS' && !sameOrigin(request)) {
    return plain(403, 'unknown origin');
  }
  if (pathname === '/api/login') {
    return method === 'POST' ? login(request, env, now) : notAllowed();
  }

  const held = await session(request, env, now);
  if (!held) return plain(401, 'Sign in first.');
  return route(signedInRoutes(held), request, env);
}
