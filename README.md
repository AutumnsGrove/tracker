# Logbook

<img src="design/icon/logbook.svg" width="96" height="96" alt="Logbook icon: two faded log entries and a tick that takes off as an arrow">

To-dos, habits and when you last did things.

**Status:** early. The whole interface from the 2026-12-30 mockups works, in light and dark, on a
phone and a computer. With your own OpenRouter key, a model guesses how heavy a thing is and asks a
few questions when the words are vague. Without one, or when it fails, plain rules on your device do
that. Keep to test data until
your copy has backups. The rest is in [PLAN.md](PLAN.md).

## What it does
| Screen | What you can do |
|---|---|
| Today | add in your own words, see what matters now, rearrange or hide the widgets |
| To-dos | group by when, tick off and undo, weights, pins, notes and a first step |
| Habits | keep them and see the recent days, with no streak to break |
| Last done | see how long it has been and log it again |
| Goals | a yearly goal with steps, a loop of activities and a journal, with no progress bar |
| Check-in | what you got done in a month, and how you felt |
| Settings | light or dark, accent color, weight guesses, mood check-in, notifications, backup file |

There is also a hosted copy for one person with no computer of their own, on Cloudflare
([docs/HOSTED.md](docs/HOSTED.md), set up with [docs/HOSTED-SETUP.md](docs/HOSTED-SETUP.md)). It is
being built.

## Start here
| You want to | Read |
|---|---|
| Work on it (or have an agent set you up) | [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md) |
| Run your own copy | [docs/INSTALL.md](docs/INSTALL.md) |
| Know how changes are made | [docs/WORKFLOW.md](docs/WORKFLOW.md) |
| Back it up or restore it | [docs/BACKUP.md](docs/BACKUP.md) |
| Measure or improve the weighting prompt | [docs/BENCH.md](docs/BENCH.md) |

## Run it
    go run ./tools/task dev      # throwaway data with sample to-dos, habits and last done, hot reload, opens http://localhost:5180
    go run ./tools/task build    # the real binary in bin/, serves http://127.0.0.1:8906

## Settings
| Variable | Default | What |
|---|---|---|
| `LOGBOOK_ADDR` | `127.0.0.1:8906` | loopback only |
| `LOGBOOK_DATA_DIR` | `data` | database and snapshots |
| `LOGBOOK_UPDATE_DIR` | `update-signal` | the update handshake |
| `LOGBOOK_ALLOWED_HOSTS` | none | names accepted besides loopback |
| `LOGBOOK_FRAME_ORIGINS` | none | who may frame it, such as Atrium |
| `LOGBOOK_LOG_FILE` | none (console) | where the log goes when there is no console, as on Windows |
| `LOGBOOK_UPDATE_TAG` | `latest` | updater only: another image tag or release, for testing rollback |
| `LOGBOOK_VAPID_KEY` | none | Web Push private key from `logbook pushkey`; empty turns notifications off |
| `LOGBOOK_MODEL_KEY` | none | this install's own OpenRouter key; empty means no model |
| `LOGBOOK_MODEL_CAP_USD` | `5` | most the models may cost in a month (UTC), then they pause |
| `LOGBOOK_DECISION_MODEL` | `typesafe/jev-1.16` | judges weight and whether to ask a question |
| `LOGBOOK_CHAT_MODEL` | `deepseek/deepseek-v4.1-flash-1214` | runs the short interview |
| `LOGBOOK_MODEL_ZDR` | `true` | only providers that keep no data |
| `LOGBOOK_MODEL_URL` | `https://openrouter.ai/api/v1` | another OpenRouter-compatible address |
| `LOGBOOK_BACKUP_REMOTE` | `r2logbook:logbook-backups` | nightly backup target (an rclone remote; its credentials stay in rclone's config) |

`logbook --env-file <path> serve` reads these from a file; a variable already set wins.

The hosted copy's settings are Worker secrets (`worker/.dev.vars.example`):
`LOGBOOK_PASSWORD_HASH`, what `node worker/scripts/hash-password.mjs` prints (without it nobody can
sign in), and `LOGBOOK_VAPID_KEY`, what `node worker/scripts/vapid-key.mjs` prints (without it there
are no notifications).

Make a notification key for a new install with `go run ./cmd/logbook pushkey` (in the image,
`/logbook pushkey`), and keep the output only in `.env`.

## The icon
Two past entries, faded, and the newest one ticked off and taking off. The art is in
`design/icon/`, and [its notes](design/icon/README.md) say how to render it again. The app ships it
as the tab icon and the Home Screen icon.

## Layout
| Path | What |
|---|---|
| `cmd/`, `internal/` | the Go server |
| `web/` | the SvelteKit app |
| `worker/` | the hosted copy: a Cloudflare Worker with D1 |
| `design/icon/` | the icon masters |
| `mockups/` | screen designs and icon options |
| `deploy/` | install scripts, update watchers and backup units for Linux and Windows, Meridian snippets |
| `tools/task/` | checks, builds and the dev stack, on Linux and Windows |
| `bench/weighting/` | synthetic cases, candidate prompts and results for the weighting benchmark |
| `tools/bench/` | run a prompt against the real decision model |
| `.agents/skills/` | project skills, including `weighting-bench` for the hill climb |

## Check it
    go run ./tools/task check
    go run ./tools/task e2e      # builds, then drives the real binary in a browser
    go run ./tools/task e2e-hosted  # the same journeys against the hosted copy's Worker
Needs Go, Node, pnpm and golangci-lint. The browser tests also need Playwright's Chromium, once:
`pnpm --dir web exec playwright install chromium`. MIT licence.
