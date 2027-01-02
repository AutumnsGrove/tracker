// A made-up phone and push service.
import { env } from 'cloudflare:workers';
import { vi } from 'vitest';
import { b64url } from '../../src/push/webpush';

export const vapid = (async () => {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
  ])) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
  const point = (await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer;
  return { secret: `${jwk.d}.${b64url(new Uint8Array(point))}`, public: b64url(new Uint8Array(point)) };
})();

export async function subscription(endpoint: string) {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])) as CryptoKeyPair;
  const point = (await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer;
  return {
    endpoint,
    keys: {
      p256dh: b64url(new Uint8Array(point)),
      auth: b64url(crypto.getRandomValues(new Uint8Array(16))),
    },
  };
}

/** Answers for every push service: a status by endpoint, 201 otherwise. Returns what was sent. */
export function pushService(answers: Record<string, number | Error> = {}) {
  const sent: Request[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const request = new Request(input as RequestInfo, init);
    sent.push(request);
    const answer = answers[request.url] ?? 201;
    if (answer instanceof Error) throw answer;
    return new Response(null, { status: answer });
  });
  return sent;
}

export const subscriptions = async () =>
  (await env.DB.prepare('SELECT endpoint, p256dh, auth FROM push_subscriptions ORDER BY endpoint').all())
    .results;
