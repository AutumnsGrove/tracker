import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseKey } from '../src/push/webpush.ts';
import { vapidKey } from './vapid-key.mjs';

test('the printed key is one the Worker can sign with, and new each time', async () => {
  const first = await vapidKey();
  const key = await parseKey(first, 'ECDSA');
  assert.equal(key.public.length, 65);
  assert.notEqual(first, await vapidKey());
});
