# Plan

## Intake
- Name: Logbook
- One sentence: To-dos, habits and when you last did things.
- Homelab doc: homelab/docs/logbook.md
- Port: 8906 (reserved 2026-12-28)
- People: Autumn and Arturo, each with their own install and data (`docs/COLLABORATION.md`); Matt, on the hosted copy (`docs/HOSTED.md`)
- Platforms: Linux and Windows 11; iPhone and Android (`docs/PLATFORMS.md`)
- Backend: Go for the installs on a machine; TypeScript on a Cloudflare Worker for the hosted copy
  (`docs/HOSTED.md`)
- Frontend: SvelteKit, shared by both
- Data: tasks and their history in SQLite on the installs and in D1 on the hosted copy: irreplaceable
- Backup: Autumn's board backs up nightly to its own R2 bucket `logbook-backups` since 2026-12-31
  (`docs/BACKUP.md`). Arturo's Windows copy still needs its own bucket in his own Cloudflare account
  (#28); keep to test data until it lands. The hosted copy backs up nightly to its own R2 bucket
  (`docs/HOSTED.md`).
- Exposure: loopback + tailscale serve for the installs; a custom Cloudflare hostname behind a single
  password login for the hosted copy
- Identity lock: Host + Origin on the installs, plus the session cookie on the hosted copy. Revisit
  before real data
- Outbound calls: Web Push to the phone's push service, only when notifications are on (a test,
  or one a day about what got done). With a model key: what is typed when adding, and weights chosen
  before, go to OpenRouter
- Secrets: the Web Push key and each install's own model key, both optional, in `.env` on the
  installs; Worker secrets (including one password hash) on the hosted copy
- Models/providers: Nova (`github.com/AutumnsGrove/nova`) to OpenRouter on the installs, direct
  OpenRouter calls on the hosted copy, capped at $5 a month each;
  `typesafe/jev-1.16` judges weight and whether to ask (decision 56),
  `deepseek/deepseek-v4.1-flash-1214` runs the interview (decision 59)
- Irreversible actions in the UI: deleting anything confirms first
- Limits: request timeouts 30 s (set); `mem_limit` 128m / `memswap_limit` 192m (a guess, measure on
  the box). Size limits: with the features
- Mockups: the 2026-12-30 set in `mockups/2026-12-30/`, in light and dark
- Meridian: everyday, build stamp, restart/stop/start/update
- Installable app: yes (manifest, icons, shell worker)
- Post-boot check: check_docker_health + check_http http://localhost:8906/healthz
- Cloudflare Worker: no for the installs on a machine; yes for the hosted copy (`docs/HOSTED.md`)
- Licence: MIT

## What it is
One place for three kinds of thing: a to-do, a habit you want to keep, and a "last done" item such
as watering the plants. It may take over from the older ProjectReminder project, which is on hold.

## Direction (2026-12-30, designed; interface built 2026-12-31; model helper and bench live 2027-01-01)
An intuitive dashboard where a light assistant helps behind the scenes, one that suggests and never
acts on its own (`docs/DECISIONS.md` 27). You say what you want to get done in your own words and,
in an interview, it asks a few questions and arranges your words into the item. Nova's Go packages
supply the models: text generation, embeddings and decision models. Arturo's direction: yearly
goals, movable widgets with pinned items, a monthly check-in and motivation (decisions 22 to 26).
The design session is done: `mockups/2026-12-30/` draws the add gesture, the dashboard, a yearly
goal, the monthly check-in, settings and the extra states, in light and dark.

## Slices
| Slice | State |
|---|---|
| 0 to 2 Skeleton, a way in, update handshake, image publishing | done; the board runs through the in-app updater (`r105.b27bd72` on 2027-01-01) |
| Working together: two people, Windows, dev stack | done |
| Web Push in `@autumnsgrove/shell` | merged; test notification proved on Autumn's iPhone 2026-12-31; Android left in #17 |
| Design session 2026-12-30: add gesture, dashboard, goals, check-in, settings | done, mockups drawn |
| The interface from the mockups, with its backend (decision 51) | built, browser and accessibility tests in CI, live on the board; a dedicated real-phone pass is still worth doing |
| The model helper (decisions 55 to 60) | built; key set on the board; weighting prompt v4 live (90.6% dev and 79.3% holdout on the bench, `docs/BENCH.md`); each install still needs its own key |
| Weighting benchmark and prompt hill climb (decision 61) | built; 93 synthetic cases, scorer, runner and the `weighting-bench` skill; `typesafe/jev-1.16` kept over `liquid/d1.3-ultra` and `morph/reflex` (`bench/weighting/RESULTS.md`) |
| The hosted copy for Matt: Worker and D1, one-password login, push, helper (decisions 62 to 66) | being built; slices 1 to 5 of 6 in `docs/HOSTED.md` |

## First working version (2026-12-30)
Tonight's agenda: `docs/handoffs/2026-12-30-tonight.md`.
In this order. Each is its own pull request, and each ends with something a person can try. Plain
screens for now; the 2026-12-30 mockups are the reference for the build after. Keep test data only on
a copy without backups: the board has nightly backups, Arturo's copy waits on #28.

| Step | Done when | State (2027-01-01) |
|---|---|---|
| A. To-dos | add one, see the list, tick it off, on a phone | done, built and live |
| B. Install on the board | on Autumn's iPhone, and a later change arrives through the Update button | done, updated through the app several times |
| C. Windows release, install and updater | the same on Arturo's machine and Android phone | release and updater published; Android install and update proved, Windows boot install and docs in #17 |
| D. Notification test | a button sends a notification to each phone | Autumn's iPhone proved 2026-12-31; Android in #17 |

After that: backups, then the rest of the product built from the 2026-12-30 mockups.
- Board backup is live: nightly to `logbook-backups`, restore drilled (`docs/BACKUP.md`). Windows
  backup is #28.
- The product from the mockups and the model helper are built and live on the board.
- Still open: #17 (Windows proof and docs) and #28 (Windows backup), both Arturo's; plus a real-phone
  pass over the interface.

## Open
See `docs/OPEN-QUESTIONS.md`.
