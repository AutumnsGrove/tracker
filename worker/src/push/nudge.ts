// At most one notification a day, and only good news: what got done this week (decisions 38 and 54).
// The rules of internal/server/nudge.go, run by a Cron Trigger.
import { stamp } from '../clean';
import { settings } from '../data/journal';
import type { Env } from '../env';
import { broadcast, phones } from './broadcast';

// From this hour of the phone's day.
const nudgeHour = 17;

/** The day and clock time an instant is, where the phone is. */
function wall(instant: Date, zone: string): { day: string; clock: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { day: `${get('year')}-${get('month')}-${get('day')}`, clock: `${get('hour')}:${get('minute')}` };
}

/** The instant a day begins in that zone. Twice, in case the clocks changed in between. */
function midnight(day: string, zone: string): Date {
  const utc = Date.parse(`${day}T00:00:00Z`);
  let guess = utc;
  for (let i = 0; i < 2; i++) {
    const local = wall(new Date(guess), zone);
    guess -= Date.parse(`${local.day}T${local.clock}:00Z`) - utc;
  }
  return new Date(guess);
}

/** Quiet hours may run past midnight. */
const quiet = (clock: string, from: string, to: string) =>
  from <= to ? clock >= from && clock < to : clock >= from || clock < to;

function monday(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

function doneSince(env: Env, since: Date, day: string): Promise<number | null> {
  return env.DB.prepare(
    `SELECT
      (SELECT count(*) FROM todos WHERE deleted_at IS NULL AND done_at >= ?1) +
      (SELECT count(*) FROM habit_checks c JOIN habits h ON h.id = c.habit_id
        WHERE h.deleted_at IS NULL AND c.day >= ?2) +
      (SELECT count(*) FROM last_done_events e JOIN last_dones l ON l.id = e.item_id
        WHERE l.deleted_at IS NULL AND e.done_on >= ?2) +
      (SELECT count(*) FROM goal_entries e JOIN goals g ON g.id = e.goal_id
        WHERE g.deleted_at IS NULL AND e.deleted_at IS NULL AND e.day >= ?2) AS n`,
  )
    .bind(stamp(since), day)
    .first<number>('n');
}

/** Sends today's notification if it is due. Says how many phones got it. */
export async function nudge(env: Env, now: Date): Promise<number> {
  const key = env.LOGBOOK_VAPID_KEY;
  if (!key) return 0;
  const chosen = await settings(env);
  if (!chosen.reminders) return 0;
  const { day, clock } = wall(now, chosen.timezone);
  if (Number(clock.slice(0, 2)) < nudgeHour || quiet(clock, chosen.quiet_from, chosen.quiet_to)) {
    return 0;
  }
  const last = await env.DB.prepare("SELECT value FROM meta WHERE key = 'nudged_day'").first<string>(
    'value',
  );
  if (last === day) return 0;
  const to = await phones(env);
  if (to.length === 0) return 0;
  const week = monday(day);
  const done = await doneSince(env, midnight(week, chosen.timezone), week);
  if (!done) return 0;
  // Marked first: a send that fails is not tried again all evening.
  await env.DB.prepare(
    `INSERT INTO meta (key, value) VALUES ('nudged_day', ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
  )
    .bind(day)
    .run();
  const { sent } = await broadcast(env, key, to, {
    title: `You did ${done} ${done === 1 ? 'thing' : 'things'} this week.`,
    body: 'Nice. Nothing else you need to do.',
    url: '/check-in',
    tag: 'logbook-week',
  });
  return sent;
}
