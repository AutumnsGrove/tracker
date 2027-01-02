# The hosted copy (Matt)

Logbook's two installs live on a machine: Autumn's board behind `tailscale serve`, Arturo's Windows
copy on his PC. Each is one person, loopback, and no accounts.

Matt wants his own Logbook too. He has no computer that stays on and is not a developer, so nothing of
his can host anything. This is the plan for a third deployment, the **hosted copy**, that runs on
Cloudflare in Autumn's account and that she looks after. It is his own logbook: his data, his login,
his address. He never sees Autumn's.

Decisions 62 to 66 record the choices below.

## What this is and is not

- It is a second implementation of `docs/API.md` in TypeScript, on Cloudflare Workers with D1, not a
  port of the Go backend. That was a deliberate choice and it is fine.
- It shares the frontend: `web/` is already a static SPA (`adapter-static`), served from the Worker
  with one new screen (login). `web/src/lib/api.ts` stays the only client; the invariants test still
  holds.
- The two installs on a machine do not change. The hard constraint "no accounts" and "loopback only"
  describe them. The hosted copy is the one place with a login, and it has exactly one.
- Nothing of Matt's is ever stored in the board's `data/logbook.db`. His rows live in his own D1
  database.
- No Lyra. Lyra is an agent loop, and the helper is deliberately not an agent (decisions 23 and 58).
  The Worker calls OpenRouter directly.

## Shape

| Piece | What |
|---|---|
| Worker | `worker/`: one Worker, plain fetch router, TypeScript |
| Storage | one D1 database, schema carried over from `internal/store/store.go` as D1 migrations |
| Frontend | the same `web/build`, plus a login screen |
| Address | a custom hostname on Autumn's Cloudflare zone (chosen at setup, never in this repo) |
| Login | one password field (see below) |
| Model helper | direct OpenRouter calls with the v4 weighting prompt, Autumn's own key, own cap |
| Push | Web Push from the Worker, VAPID key for this deployment only |
| Backup | nightly Cron Trigger export to its own R2 bucket |
| Deploy | GitHub Actions on every merge to `main`, using a Cloudflare API token in repo secrets |
| Update button | not applicable; `/api/update` answers as a hosted build |

Every Cloudflare step is done with the `cf` CLI (house rule), never hand-rolled API calls. Queries
stay anonymous.

## The login

Kept as simple as it can be while still being safe on the public internet.

- One password field, no username. One person, one credential.
- The password is hashed with PBKDF2-SHA256 through WebCrypto (Workers has no native argon2) and
  only that hash lives in a Worker secret. A small script in `worker/` reads the password from a
  prompt and prints the hash; the plaintext is never stored, written down or committed.
- Better Auth was weighed and not taken (decision 66): it expects an email and would have almost
  everything switched off for one password field and no sign-up.
- A correct password issues an opaque random token, stored as a row in D1. The cookie is
  `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=31536000`.
- Because the token is a row, deleting it logs Matt out. Settings gets a **Log out** button that
  deletes the row and clears the cookie. A year-long cookie is fine when it can be revoked.
- `/login` is rate-limited (Cloudflare rate-limiting rule, or a D1 counter if that needs no rule
  change) so the form cannot be guessed at.
- State-changing requests keep the same-origin check the Go server has, and `GET /healthz` returns
  exactly `status` and `version` as before.

## Data and backups

- D1, with STRICT tables. Rows keep what the Go schema keeps: UUIDv7 ids, UTC times, `origin`, and
  deletes told apart from never-existed, so sharing later stays possible (docs/COLLABORATION.md).
- A nightly Cron Trigger (08:20 UTC) exports the database to an R2 bucket, the same idea as
  `docs/BACKUP.md`: one `db/logbook-YYYY-MM-DD.sql` a day, read back and compared before it counts,
  the newest 30 kept. Sessions are left out. A restore is drilled before Matt puts anything real in
  (`docs/HOSTED-SETUP.md`).
- D1 Time Travel (7 days on Workers Free, 30 on Paid) is a second line, not the backup, and a restore
  is in place rather than an archive.
- The model key is Autumn's, separate from the board's key, with its own monthly cap, so his use does
  not eat the board's $5 (decision 29). What is typed when adding goes to OpenRouter, as on the board
  (decision 28), and the ZDR and off-switch rules (decisions 57 and 58) carry over.
- Push subscriptions are per origin, so Matt's phone subscribes to his address, not Autumn's.

## Slices
Slices 1 to 5 are built. No real phone has received a notification yet. What Autumn has to run is in `docs/HOSTED-SETUP.md`.


Each slice is its own branch, issue and pull request. Deploy early so there is something real to look
at from slice 1.

| # | Slice | Done when |
|---|---|---|
| 1 | Worker skeleton, D1 and deploy | the Worker answers `/healthz` and serves the frontend at the hostname, the D1 migrations match the Go schema, the GitHub Actions workflow deploys on merge |
| 2 | Login | one password field, session row, one-year cookie, rate limit, Log out, and the login screen in `web/` going through `api.ts` |
| 3 | The data endpoints | to-dos, habits, last done, moods, goals, check-ins and settings match `docs/API.md`, with contract tests |
| 4 | Backups | nightly Cron Trigger export to R2, verified, and a restore drilled into a scratch database |
| 5 | Push | VAPID for this deployment, subscribe/unsubscribe/test, the daily nudge, and one real phone proof |
| 6 | The model helper | `GET /api/assist`, read and interview through OpenRouter, the v4 prompt, the cap, the switch, and a replay of the weighting bench for parity |

New dependencies land in `STACK.md` in the slice that adds them. Nothing is added to the board's Go
backend for this: `internal/`, `cmd/` and the Docker deploy stay as they are.

## Open

- The hostname, and the Worker and D1 names, chosen with `cf` at setup and kept out of the repo.
- Matt's password. Matt picks it with Autumn and types it into the hash script, so only the
  derived hash reaches a Worker secret. The plaintext is never stored in a file or pasted into a chat
  message.

## Known

- Matt's phone is an iPhone. Push only works from a Home Screen install, and a new deploy needs the
  app closed and reopened twice before the new shell shows. Slice 5's proof and the setup checklist
  (slice 1 adds it as `docs/HOSTED-SETUP.md`) both say so.
