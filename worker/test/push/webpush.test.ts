import { describe, expect, it } from 'vitest';
import { b64, b64url, encrypt, parseKey, token } from '../../src/push/webpush';

// The worked example of RFC 8291, section 5 and appendix A: values this code did not produce.
const plain = 'When I grow up, I want to be a watermelon';
const auth = 'BTBZMqHH6r4Tts7J_aSIgg';
const uaPublic = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';
const asPrivate = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw';
const salt = 'DGv6ra1nlYgDCS1FRnbzlw';
const body =
  'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN';

// The sender's public half is carried in the message itself, after salt, record size and length.
const asPublic = b64url(b64(body).slice(21, 86));

describe('Web Push', () => {
  it('encrypts as RFC 8291 says', async () => {
    const sender = await parseKey(`${asPrivate}.${asPublic}`, 'ECDH');
    const got = await encrypt(
      new TextEncoder().encode(plain),
      b64(uaPublic),
      b64(auth),
      sender,
      b64(salt),
    );
    expect(b64url(got)).toBe(body);
  });

  it('signs a VAPID token the push service can check', async () => {
    const key = await parseKey(`${asPrivate}.${asPublic}`, 'ECDSA');
    const [head, claims, signature] = (
      await token(key, 'https://push.example.test', new Date('2031-01-02T03:04:05Z'))
    ).split('.') as [string, string, string];
    expect(JSON.parse(new TextDecoder().decode(b64(head)))).toStrictEqual({ typ: 'JWT', alg: 'ES256' });
    expect(JSON.parse(new TextDecoder().decode(b64(claims)))).toStrictEqual({
      aud: 'https://push.example.test',
      exp: Date.parse('2031-01-02T15:04:05Z') / 1000,
      sub: 'https://github.com/AutumnsGrove/logbook',
    });
    const point = await crypto.subtle.importKey(
      'raw',
      b64(asPublic),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    const signed = new TextEncoder().encode(`${head}.${claims}`);
    expect(
      await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, point, b64(signature), signed),
    ).toBe(true);
  });

  it('refuses a secret that is not a key', async () => {
    for (const bad of ['', 'AAAA', `${asPrivate}`, `${asPrivate}.AAAA`, `!!!.${asPublic}`]) {
      await expect(parseKey(bad, 'ECDSA'), bad).rejects.toThrow('LOGBOOK_VAPID_KEY');
    }
  });
});
