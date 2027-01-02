# API

The shape of every endpoint the app calls. The one typed client is `web/src/lib/api.ts`:
components import from it and never call `fetch` (`internal/invariants` checks this). Only Autumn
edits `api.ts` (decision 49); each endpoint lands in the same pull request as its function there and
its row here.

Rules for all of them:

- Loopback and the tailnet only for the installs on a machine. The hosted copy (`docs/HOSTED.md`)
  serves this same contract on a public hostname behind its one password login, checked on every
  route but `/healthz`. The Host and Origin guards apply to everything except `/healthz`.
- Nothing under `/api` or `/healthz` is ever cached (`Cache-Control: no-store`).
- Times are UTC ISO 8601 strings. Ids are unique across installs, never a bare row counter.
- A refused request replies plain text saying how to fix it; the client shows that text as the
  error. The update functions still throw `The server answered <status>.`.
- A write is JSON with `Content-Type: application/json`; anything else is 415. An oversized body
  is 413.

## What is different on the hosted copy

Every route below the sign-in ones is served by the hosted copy's Worker (`worker/`) with the same
bodies, status codes and sentences, on D1. Only these answer differently:

| Route | Hosted copy |
|---|---|
| `POST /api/login`, `POST /api/logout`, `GET /api/me` | only here |
| `GET /api/update` | `{"hosted": true, "installed": false, "pending": false}` |
| `POST /api/update/check`, `POST /api/update/apply` | 409, in plain words: it updates itself |
| `GET /api/backup` | the last night the Worker's own export was read back from its bucket |
| `GET /api/assist`, `POST /api/assist/*` | not configured and 503 until the hosted helper is built |

## Signing in (hosted copy only)

The installs on a machine have no accounts and none of these routes, and never answer 401. On the
hosted copy every `/api` route but `POST /api/login` needs a live session, and without one replies
401 `Sign in first.`. A write whose `Origin` is not the app's own is 403 `unknown origin`. The app
shows its sign-in screen on a 401.

### `POST /api/login`

Body `{"password": "..."}`. A right password replies 200 `{"signed_in": true}` and sets the session
cookie (`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=31536000`). A wrong one is 401
`That is not the password.`. After five tries from one address, or fifty from everywhere, within 15
minutes it is 429. With no password set up it is 503.

### `POST /api/logout`

Ends this session and clears the cookie. Replies 204.

### `GET /api/me`

`{"signed_in": true}`, or the 401 above.

## `GET /healthz`

Outside the guards, so Meridian and the post-boot check always reach it. Exactly two fields:

```json
{ "status": "ok", "version": "<build>" }
```

## `GET /api/update`

```json
{
  "installed": true,
  "pending": false,
  "available": { "update_available": true, "latest": "<version>" },
  "result": { "status": "ok", "detail": "..." }
}
```

`available` and `result` are absent until there is something to say. `result.status` is `ok`,
`failed` or `skipped`.

The hosted copy is deployed for you, so it replies `{"hosted": true, "installed": false,
"pending": false}` and the app shows no update buttons.

## `POST /api/update/check`

Asks the watcher to check. Replies 202 with no body.

## `POST /api/update/apply`

Asks the watcher to update. Replies 202 with no body. The watcher answers later; read
`GET /api/update` for the result.

## To-dos

A to-do is:

```json
{ "id": "<uuidv7>", "title": "Water the plants", "created_at": "2026-12-31T09:00:00.000000000Z", "done_at": "2026-12-31T10:00:00.000000000Z" }
```

`done_at` is absent while the to-do is open. Titles are trimmed, one line, 1 to 500 characters.

A to-do may also carry these, each left out when empty:

| Field | What |
|---|---|
| `due_on` | the day it is due, `YYYY-MM-DD` |
| `weight` | 1 light, 2 medium, 3 heavy. A suggestion, never forced (decision 32) |
| `weight_suggested` | the app guessed the weight and nobody has changed it |
| `pinned` | kept at the top |
| `notes` | several lines, up to 2000 characters |
| `first_step` | one line |

### `GET /api/todos`

Open to-dos oldest first, then up to 50 finished ones most recently done first. `[]` when there
are none.

### `POST /api/todos`

Body `{"title": "..."}`, plus any of the fields above. Replies 201 with the new to-do. A title that
is blank, too long or has control characters is 400, as is a bad day or weight.

### `GET /api/todos/done?since=<RFC 3339>&until=<RFC 3339>`

Everything finished from `since` up to `until`, oldest first: the week's count and the monthly
receipt. A missing or bad time is 400.

### `PATCH /api/todos/{id}`

Body is any of `title` and the fields above; what is left out stays. An empty `due_on`, `notes` or
`first_step` clears it, and `weight` 0 removes the weight. Replies 200 with the to-do.

### `DELETE /api/todos/{id}`

Replies 204. An unknown or already deleted id is 404. The app asks first.

### `POST /api/todos/{id}/done`

Body `{"done": true}` or `{"done": false}`. Replies 200 with the to-do. Ticking an already
finished to-do keeps its first `done_at`. A missing `done` is 400; an unknown id is 404.

## Habits

A habit is:

```json
{ "id": "<uuidv7>", "title": "Drink water", "per_week": 7, "created_at": "2026-12-31T09:00:00.000000000Z", "days": ["2026-12-29", "2026-12-30"] }
```

`days` lists every day the habit was done, oldest first, one entry per day (the phone's own calendar
day as `YYYY-MM-DD`). `per_week` is 1 to 7. A day may be today or in the past; one day ahead of UTC
is allowed for time zones already on tomorrow, and a future date is refused.

### `GET /api/habits`

Every habit, oldest first, each with its `days`. `[]` when there are none.

### `POST /api/habits`

Body `{"title": "...", "per_week": 5}`. Replies 201 with the habit. A missing or out-of-range
`per_week`, or a bad title, is 400.

### `POST /api/habits/{id}/check`

Body `{"day": "YYYY-MM-DD", "done": true}` or `false`. Replies 200 with the habit. A day counts once
(ticking twice keeps one entry); `done: false` removes that day. A missing `done` or bad day is 400;
an unknown id is 404.

### `PATCH /api/habits/{id}`

Body `{"title": "...", "per_week": 5}`: send only what changes, at least one. Replies 200 with the
habit.

### `DELETE /api/habits/{id}`

Replies 204; unknown is 404.

## Last done

A last-done item is:

```json
{ "id": "<uuidv7>", "title": "Water the plants", "usual_days": 5, "created_at": "2026-12-31T09:00:00.000000000Z", "days": ["2026-12-25"] }
```

`usual_days` is 0 to 3650, where 0 means it has no usual gap. `days` works like a habit's.

### `GET /api/last-done`

Every item, oldest first, each with its `days`. `[]` when there are none.

### `POST /api/last-done`

Body `{"title": "...", "usual_days": 5}` (`usual_days` may be left out, meaning 0). Replies 201 with
the item. A bad title or out-of-range gap is 400.

### `POST /api/last-done/{id}/did`

Body `{"day": "YYYY-MM-DD", "done": true}` or `false`. Replies 200 with the item. One day counts once;
`done: false` takes a mistaken tap back. A missing `done` or bad day is 400; an unknown id is 404.

### `PATCH /api/last-done/{id}`

Body `{"title": "...", "usual_days": 5}`: send only what changes, at least one. Replies 200 with the
item.

### `DELETE /api/last-done/{id}`

Replies 204; unknown is 404.

## Mood

A mood is `{"id", "day", "value", "created_at"}`, `value` 1 to 5 in half steps.

### `GET /api/moods?from=YYYY-MM-DD&to=YYYY-MM-DD`

Both days included, oldest first.

### `POST /api/moods`

Body `{"day": "YYYY-MM-DD", "value": 4.5}`. Replies 201. Each check-in is kept.

## Goals

```json
{ "id": "<uuidv7>", "kind": "yearly", "title": "Bake more bread", "year": 2031, "note": "",
  "loop": ["Try a new loaf", "Bake it again"],
  "steps": [{ "id": "<uuidv7>", "title": "Buy flour", "done_at": "..." }],
  "entries": [{ "id": "<uuidv7>", "title": "Baked the first loaf", "day": "2031-01-04" }],
  "created_at": "..." }
```

`kind` is `yearly` (needs a `year`) or `project`. There is no progress score (decision 35).
`entries` are newest first.

| Route | Body | Reply |
|---|---|---|
| `GET /api/goals` | | every goal |
| `POST /api/goals` | `kind`, `title`, `year`, `note`, `loop`, `steps` (titles) | 201 goal |
| `PATCH /api/goals/{id}` | any of `title`, `note`, `loop` | 200 goal |
| `DELETE /api/goals/{id}` | | 204 |
| `POST /api/goals/{id}/entries` | `title`, `day` | 201 goal |
| `DELETE /api/goals/{id}/entries/{entry}` | | 200 goal |
| `POST /api/goals/{id}/steps` | `title` | 201 goal |
| `POST /api/goals/{id}/steps/{step}` | `done` | 200 goal |
| `DELETE /api/goals/{id}/steps/{step}` | | 200 goal |

## Monthly check-in

`GET /api/checkins/{YYYY-MM}` replies `{"month", "note", "saved_at"}`; `saved_at` is absent and
`note` empty until something is kept. `PUT` with `{"note": "..."}` keeps it.

## Settings

One set per install, shared by every device that opens it.

```json
{ "appearance": "auto", "accent": "ink", "suggest_weights": true, "mood_on_open": true,
  "reminders": false, "quiet_from": "22:00", "quiet_to": "08:00", "timezone": "UTC",
  "widgets": ["pinned", "week", "first", "today", "again", "suggestion", "goal", "checkin"] }
```

`appearance` is `light`, `dark` or `auto`; `accent` is `ink`, `indigo`, `violet`, `teal`, `coral` or
`amber`; `widgets` is the dashboard in order, from the names above plus `mood`,
each at most once (`mood` is off until added). `use_model` (default true) lets a configured
model help. `GET /api/settings` reads them; `PUT` replaces them all. A bad value is 400.

## The model helper
Only when the install has `LOGBOOK_MODEL_KEY`. Nothing here writes a to-do: the browser saves through
the to-do routes after a tap, and uses its own rules whenever these fail.

### `GET /api/assist`
`{"configured", "on", "paused", "spent_usd", "cap_usd", "chat_model", "decision_model"}`. `on` is
the `use_model` setting; `paused` means this month's (UTC) cap is spent.

### `POST /api/assist/read`
Body `{"text": "...", "today": "YYYY-MM-DD"}`, text up to 500 characters. Replies
`{"needs_questions": true, "weight": 1}` (1 light to 3 heavy).

### `POST /api/assist/interview`
Body `{"today", "turns": [{"who": "you", "text": "..."}]}`: up to 12 lines, the first yours, the
rest `you` or `app`. Replies `{"question", "title", "first_step", "notes"}`. An empty
`question` means there is nothing more to ask; after three it is always empty. Title, step and notes
are held to the words you typed. It never gives a date: the browser reads
dates from your words.

Errors: 400 bad input; 503 no key, switched off, or the cap is spent; 502 the model failed.

## `GET /api/backup`

`{"last": "<time>"}` when the nightly backup has run, otherwise `{}`. On the hosted copy the time is
set by the Worker's Cron Trigger, only after the file in R2 read back the same (`docs/HOSTED.md`).

## Notifications

With `reminders` on, the server sends one notification a day, from 17:00 in the `timezone` of the
settings and never in quiet hours, saying how many things got done this week. A week with nothing
done sends nothing. It is not an HTTP route.

On the hosted copy a Cron Trigger looks every quarter hour, so it arrives within 15 minutes of the
board's rule.

`LOGBOOK_VAPID_KEY` holds this install's push key (on the hosted copy a Worker secret, in the form
`worker/scripts/vapid-key.mjs` prints). Without it the subscribe and test routes answer
503 and `GET /api/push` says notifications are off.

### `GET /api/push`

```json
{ "enabled": true, "public_key": "<applicationServerKey>" }
```

When no key is set the reply is `{"enabled": false}` with no `public_key`.

### `POST /api/push/subscribe`

Body is the browser's `PushSubscription.toJSON()` without `expirationTime`:

```json
{ "endpoint": "https://...", "keys": { "p256dh": "...", "auth": "..." } }
```

The server validates it before storing; the same endpoint again replaces its keys. Replies 201
`{"subscribed": true}`. An invalid subscription is 400; no key on the install is 503.

### `POST /api/push/unsubscribe`

Body `{"endpoint": "..."}`. Replies 200 `{"subscribed": false}`. Forgetting an endpoint that is
not there is fine; a missing endpoint is 400.

### `POST /api/push/test`

Sends the test notification to every stored phone and forgets any the push service says are
gone. All phones are sent to at once and the whole send waits at most 15 seconds. Replies 200 with
`{"sent": n}`. If no send succeeded and at least one failed it is 502 plain text; no key on the
install is 503.
