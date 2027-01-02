import { describe, expect, it } from 'vitest';
import { daysAhead, id, send, time, today, useEmptyLogbook } from '../client';

useEmptyLogbook();

describe('moods', () => {
  it('keeps each check-in, in half steps', async () => {
    const first = await send('POST', '/api/moods', { day: today(), value: 4.5 }, 201);
    expect(first).toStrictEqual({ id, day: today(), value: 4.5, created_at: time });
    await send('POST', '/api/moods', { day: today(), value: 2 }, 201);
    await send('POST', '/api/moods', { day: '2020-01-01', value: 3 }, 201);
    const list = await send('GET', `/api/moods?from=${today()}&to=${today()}`, undefined, 200);
    expect(list.map((m: any) => m.value)).toStrictEqual([4.5, 2]);
  });

  it('refuses bad values', async () => {
    const post = (body: object) => send('POST', '/api/moods', body, 400);
    expect(await post({ day: today() })).toBe('Pick a mood first.\n');
    for (const value of [0.5, 5.5, 3.2]) {
      expect(await post({ day: today(), value })).toBe('A mood is 1 to 5, in half steps.\n');
    }
    await post({ day: daysAhead(3), value: 3 });
    for (const query of ['', '?from=2031-01-01', '?from=2031-1-1&to=2031-01-01']) {
      expect(await send('GET', `/api/moods${query}`, undefined, 400)).toBe('Say which days, as YYYY-MM-DD.\n');
    }
  });
});

describe('the monthly check-in', () => {
  it('is empty until something is kept, and then replaced', async () => {
    const path = '/api/checkins/2031-01';
    expect(await send('GET', path, undefined, 200)).toStrictEqual({ month: '2031-01', note: '' });
    const kept = await send('PUT', path, { note: ' A good month ' }, 200);
    expect(kept).toStrictEqual({ month: '2031-01', note: 'A good month', saved_at: time });
    await send('PUT', path, { note: 'Better' }, 200);
    expect((await send('GET', path, undefined, 200)).note).toBe('Better');
  });

  it('refuses a bad month or a note too long', async () => {
    const month = 'Say which month, as YYYY-MM.\n';
    expect(await send('GET', '/api/checkins/soon', undefined, 400)).toBe(month);
    expect(await send('PUT', '/api/checkins/2031-13', { note: 'x' }, 400)).toBe(month);
    await send('PUT', '/api/checkins/2031-01', { note: 'a'.repeat(2001) }, 400);
  });
});

const defaults = {
  appearance: 'auto',
  accent: 'ink',
  suggest_weights: true,
  mood_on_open: true,
  reminders: false,
  quiet_from: '22:00',
  quiet_to: '08:00',
  timezone: 'UTC',
  widgets: ['pinned', 'week', 'first', 'today', 'again', 'suggestion', 'goal', 'checkin'],
  use_model: true,
};

describe('settings', () => {
  it('start at the defaults and are replaced as a whole', async () => {
    expect(await send('GET', '/api/settings', undefined, 200)).toStrictEqual(defaults);
    const mine = { ...defaults, appearance: 'dark', timezone: 'America/New_York', widgets: ['mood'] };
    expect(await send('PUT', '/api/settings', mine, 200)).toStrictEqual(mine);
    expect(await send('GET', '/api/settings', undefined, 200)).toStrictEqual(mine);
    const none = await send('PUT', '/api/settings', { ...mine, widgets: null }, 200);
    expect(none.widgets).toStrictEqual([]);
  });

  it.each([
    [{ appearance: 'sepia' }, 'Appearance is light, dark or auto.'],
    [{ accent: 'mud' }, 'Pick one of the accent colors.'],
    [{ quiet_from: '25:00' }, 'Quiet hours are times such as 22:00.'],
    [{ quiet_to: '8:00' }, 'Quiet hours are times such as 22:00.'],
    [{ timezone: 'Nowhere/Else' }, 'That time zone is not known.'],
    [{ timezone: '' }, 'That time zone is not known.'],
    [{ timezone: 'Local' }, 'That time zone is not known.'],
    [{ timezone: '+05:00' }, 'That time zone is not known.'],
    [{ widgets: ['mood', 'mood'] }, 'Each widget can be on the dashboard once.'],
    [{ widgets: ['clock'] }, 'Each widget can be on the dashboard once.'],
  ])('refuses %o', async (change, why) => {
    expect(await send('PUT', '/api/settings', { ...defaults, ...change }, 400)).toBe(`${why}\n`);
    expect(await send('GET', '/api/settings', undefined, 200)).toStrictEqual(defaults);
  });
});

describe('what this copy does not have yet, or ever', () => {
  it('answers like an install without it', async () => {
    expect(await send('GET', '/api/backup', undefined, 200)).toStrictEqual({});
    expect(await send('GET', '/api/assist', undefined, 200)).toStrictEqual({
      configured: false,
      on: false,
      paused: false,
      spent_usd: 0,
      cap_usd: 0,
    });
    await send('POST', '/api/assist/read', {}, 503);
    await send('POST', '/api/assist/interview', {}, 503);
  });

  it('does not pretend to update', async () => {
    const why = 'This copy updates itself. Every change is deployed for you.\n';
    expect(await send('POST', '/api/update/check', undefined, 409)).toBe(why);
    expect(await send('POST', '/api/update/apply', undefined, 409)).toBe(why);
  });
});
