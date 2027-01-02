// Web Push with WebCrypto: message encryption (RFC 8291), VAPID (RFC 8292) and the request to the
// push service (RFC 8030). A port of shared-shell/webpush, which the board uses.

// Who is sending, for the browser makers' push services. It is a URL, not a secret.
const subject = 'https://github.com/AutumnsGrove/logbook';
const maxEndpoint = 2048;

export const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

export function b64(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[\w-]*$/.test(text)) throw new Error('not base64url');
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

const utf8 = (text: string) => new TextEncoder().encode(text);

function join(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.byteLength;
  }
  return out;
}

export type Key = { private: CryptoKey; public: Uint8Array<ArrayBuffer> };

/**
 * The LOGBOOK_VAPID_KEY secret, `private.public` in base64url, as scripts/vapid-key.mjs prints it.
 * WebCrypto cannot work the public half out from the private one, so both are kept.
 */
export async function parseKey(secret: string, use: 'ECDSA' | 'ECDH'): Promise<Key> {
  try {
    const [d, point] = secret.split('.');
    const publicKey = b64(point ?? '');
    if (publicKey.length !== 65 || publicKey[0] !== 4 || b64(d ?? '').length !== 32) throw new Error();
    const jwk = {
      kty: 'EC',
      crv: 'P-256',
      d,
      x: b64url(publicKey.slice(1, 33)),
      y: b64url(publicKey.slice(33)),
    };
    const privateKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: use, namedCurve: 'P-256' },
      false,
      [use === 'ECDSA' ? 'sign' : 'deriveBits'],
    );
    return { private: privateKey, public: publicKey };
  } catch {
    throw new Error('LOGBOOK_VAPID_KEY is not a key that scripts/vapid-key.mjs printed');
  }
}

/** A phone's public key, or a throw when it is not a point on the curve. */
const phoneKey = (raw: Uint8Array<ArrayBuffer>) =>
  crypto.subtle.importKey('raw', raw, { name: 'ECDH', namedCurve: 'P-256' }, false, []);

async function hkdf(
  ikm: Uint8Array<ArrayBuffer>,
  salt: Uint8Array<ArrayBuffer>,
  info: Uint8Array<ArrayBuffer>,
  length: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8,
  );
  return new Uint8Array(bits);
}

/** RFC 8291 with a single aes128gcm record (RFC 8188). */
export async function encrypt(
  plain: Uint8Array,
  uaPublic: Uint8Array<ArrayBuffer>,
  auth: Uint8Array<ArrayBuffer>,
  sender: Key,
  salt: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  // `public` is the WebCrypto name; the Workers types spell it otherwise.
  const ecdh = { name: 'ECDH', public: await phoneKey(uaPublic) } as unknown as Parameters<
    SubtleCrypto['deriveBits']
  >[0];
  const shared = new Uint8Array(await crypto.subtle.deriveBits(ecdh, sender.private, 256));
  const ikm = await hkdf(shared, auth, join(utf8('WebPush: info\0'), uaPublic, sender.public), 32);
  const cek = await hkdf(ikm, salt, utf8('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(ikm, salt, utf8('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // 0x02 marks the last record.
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    aes,
    join(plain, new Uint8Array([2])),
  );
  const header = new Uint8Array(5);
  new DataView(header.buffer).setUint32(0, 4096);
  header[4] = sender.public.length;
  return join(salt, header, sender.public, new Uint8Array(sealed));
}

/** The VAPID JWT, signed ES256. */
export async function token(key: Key, audience: string, now: Date): Promise<string> {
  const exp = Math.floor(now.getTime() / 1000) + 12 * 3600;
  const part = (value: object) => b64url(utf8(JSON.stringify(value)));
  const signing = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: audience, exp, sub: subject })}`;
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key.private,
    utf8(signing),
  );
  return `${signing}.${b64url(new Uint8Array(signature))}`;
}

export type Subscription = { endpoint: string; p256dh: string; auth: string };

/** Checks a subscription before it is stored: it comes from a client. */
export async function isSubscription(sub: Subscription): Promise<boolean> {
  if (sub.endpoint.length > maxEndpoint || !URL.canParse(sub.endpoint)) return false;
  const url = new URL(sub.endpoint);
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '') return false;
  try {
    await phoneKey(b64(sub.p256dh));
    return b64(sub.auth).length === 16;
  } catch {
    return false;
  }
}

/** What the shell's push worker shows. url is a path in the app, opened on a tap. */
export type Message = { title: string; body?: string; url?: string; tag?: string };

export class Gone extends Error {}

/** Hands one message to one phone's push service. No error carries the endpoint. */
export async function push(
  secret: string,
  sub: Subscription,
  message: Message,
  signal: AbortSignal,
  now = new Date(),
): Promise<void> {
  const url = new URL(sub.endpoint);
  const ephemeral = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, [
    'deriveBits',
  ])) as CryptoKeyPair;
  const sender: Key = {
    private: ephemeral.privateKey,
    public: new Uint8Array((await crypto.subtle.exportKey('raw', ephemeral.publicKey)) as ArrayBuffer),
  };
  const body = await encrypt(
    utf8(JSON.stringify(message)),
    b64(sub.p256dh),
    b64(sub.auth),
    sender,
    crypto.getRandomValues(new Uint8Array(16)),
  );
  const vapid = await parseKey(secret, 'ECDSA');
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${await token(vapid, url.origin, now)}, k=${b64url(vapid.public)}`,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '86400',
    },
    body,
    redirect: 'manual',
    signal,
  });
  await res.body?.cancel();
  if (res.status === 404 || res.status === 410) throw new Gone(`${url.host} says it is gone`);
  if (!res.ok) throw new Error(`${url.host} answered ${res.status}`);
}
