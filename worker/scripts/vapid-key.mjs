// Prints a new Web Push key for the LOGBOOK_VAPID_KEY Worker secret, like `logbook pushkey` on the
// board. Keep it: replacing it ends every phone's subscription.
import { pathToFileURL } from 'node:url';
import { b64url } from '../src/push/webpush.ts';

export async function vapidKey() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
  ]);
  const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const point = await crypto.subtle.exportKey('raw', pair.publicKey);
  return `${d}.${b64url(new Uint8Array(point))}`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(`${await vapidKey()}\n`);
}
