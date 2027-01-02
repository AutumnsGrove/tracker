// The nightly backup (docs/HOSTED.md, slice 4), against a real local D1 and R2. All data is made up.
import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { backup, dump } from '../src/backup';
import type { Env } from '../src/env';
import worker, { crons } from '../src/index';
import { send, useEmptyLogbook } from './client';

useEmptyLogbook();

beforeEach(async () => {
  const { objects } = await env.BACKUPS.list();
  if (objects.length) await env.BACKUPS.delete(objects.map((o) => o.key));
});

const night = new Date('2031-03-05T08:20:00Z');
const keys = async () => (await env.BACKUPS.list()).objects.map((o) => o.key);
const last = () => send('GET', '/api/backup', undefined, 200);

const awkward = "Ring O'Hara; then\n-- not a comment\n'quoted' and done";
async function fill() {
  const todo = await send('POST', '/api/todos', { title: "Mum's parcel", notes: awkward }, 201);
  await send('POST', `/api/todos/${todo.id}/done`, { done: true }, 200);
  const habit = await send('POST', '/api/habits', { title: 'Stretch', per_week: 3 }, 201);
  await send('POST', `/api/habits/${habit.id}/check`, { day: '2021-01-02', done: true }, 200);
  await send('POST', '/api/goals', { kind: 'project', title: 'Garden', steps: ['Dig'] }, 201);
  await send('POST', '/api/moods', { day: '2021-01-02', value: 3.5 }, 201);
}

/** The real bucket, but for one thing that goes wrong. */
function bucket(over: Partial<Record<'put' | 'get', unknown>>): Env {
  const real = env.BACKUPS;
  return {
    ...env,
    BACKUPS: {
      put: real.put.bind(real),
      get: real.get.bind(real),
      list: real.list.bind(real),
      delete: real.delete.bind(real),
      ...over,
    } as R2Bucket,
  };
}

/** Reads the uploaded file back, but changed on the way. */
const readBack = (change: (bytes: Uint8Array) => Uint8Array) => async (key: string) => {
  const stored = await (await env.BACKUPS.get(key))!.arrayBuffer();
  const bytes = change(new Uint8Array(stored));
  return { size: bytes.byteLength, arrayBuffer: async () => bytes.slice().buffer };
};

describe('a good night', () => {
  it('writes a dated file, and only then says so', async () => {
    await fill();
    expect(await last()).toStrictEqual({});
    await backup(env, night);
    expect(await keys()).toStrictEqual(['db/logbook-2031-03-05.sql']);
    expect(await last()).toStrictEqual({ last: '2031-03-05T08:20:00.000000000Z' });
  });

  it('restores into an empty database exactly, without anyone signed in', async () => {
    await fill();
    // Taken before the night, which writes its heartbeat afterwards.
    const statements = await dump(env.DB);
    await backup(env, night);
    const file = await (await env.BACKUPS.get('db/logbook-2031-03-05.sql'))!.text();
    // The uploaded file is exactly what is restored below.
    expect(file).toBe(`${statements.join('\n')}\n`);
    expect(file).toContain("'Mum''s parcel'");
    expect(file).not.toMatch(/INSERT INTO "(sessions|login_attempts)"/);

    await env.SCRATCH.batch(statements.map((s) => env.SCRATCH.prepare(s)));
    for (const table of ['todos', 'habits', 'habit_checks', 'goals', 'goal_steps', 'moods']) {
      const read = (db: D1Database) =>
        db.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all().then((r) => r.results);
      expect(await read(env.SCRATCH), table).toStrictEqual(await read(env.DB));
      expect((await read(env.SCRATCH)).length, table).toBeGreaterThan(0);
    }
    // The next deploy must not apply the migrations a second time.
    const applied = (db: D1Database) =>
      db.prepare('SELECT name FROM d1_migrations ORDER BY id').all().then((r) => r.results);
    expect(await applied(env.SCRATCH)).toStrictEqual(await applied(env.DB));
  });

  it('keeps the newest thirty and leaves other files alone', async () => {
    for (let day = 1; day <= 31; day++) {
      await env.BACKUPS.put(`db/logbook-2031-01-${String(day).padStart(2, '0')}.sql`, 'x');
    }
    await env.BACKUPS.put('db/keep-me.txt', 'x');
    await backup(env, night);
    const left = await keys();
    expect(left).toHaveLength(31);
    expect(left).not.toContain('db/logbook-2031-01-01.sql');
    expect(left).not.toContain('db/logbook-2031-01-02.sql');
    expect(left).toContain('db/logbook-2031-01-03.sql');
    expect(left).toContain('db/logbook-2031-03-05.sql');
    expect(left).toContain('db/keep-me.txt');
  });

  it('runs from the cron trigger, dated by the schedule', async () => {
    await worker.scheduled!({ cron: crons.backup, scheduledTime: night.getTime() } as ScheduledController, env);
    expect(await keys()).toStrictEqual(['db/logbook-2031-03-05.sql']);
  });
});

describe('a bad night', () => {
  const old = 'db/logbook-2031-01-01.sql';
  beforeEach(async () => {
    for (let day = 1; day <= 30; day++) {
      await env.BACKUPS.put(`db/logbook-2031-01-${String(day).padStart(2, '0')}.sql`, 'good');
    }
  });

  it.each([
    ['the upload fails', { put: async () => Promise.reject(new Error('no room')) }, 'no room'],
    ['nothing reads back', { get: async () => null }, 'read back'],
    ['what reads back is cut short', { get: readBack((b) => b.slice(0, -1)) }, 'read back'],
    ['one byte of it differs', { get: readBack((b) => b.map((v, i) => (i ? v : v ^ 1))) }, 'read back'],
  ])('when %s, nothing old is deleted and no heartbeat is written', async (_, over, why) => {
    await expect(backup(bucket(over), night)).rejects.toThrow(why);
    const left = await keys();
    expect(left).toContain(old);
    expect(left).toHaveLength(30);
    expect(await last()).toStrictEqual({});
  });

  it('refuses a database with no tables, so an unbuilt one cannot rotate out the good copies', async () => {
    await expect(backup({ ...env, DB: env.EMPTY }, night)).rejects.toThrow('no tables');
    expect(await keys()).toHaveLength(30);
  });
});
