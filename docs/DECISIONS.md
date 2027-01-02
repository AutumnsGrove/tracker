# Decisions

Appended, never edited.

1. 2026-12-28: its own repo and app, not a screen inside the desktop. The desktop frames it.
2. 2026-12-28: the household shape from `homelab/docs/project-start.md`, on port 8906.
3. 2026-12-28: host networking, so the loopback rule is literally true inside the container.
4. 2026-12-28: the mockups in `mockups/` are the UI: four tabs (Today, To-dos, Habits, Last done)
   and one add sheet for all three kinds.
5. 2026-12-28: a habit counts times per week, not a streak, so one missed day resets nothing.
6. 2026-12-28: a "last done" item may have a usual gap, and is marked in words and amber once it is
   past. Phone notifications are still open.
7. 2026-12-28: renamed Tracker to Logbook. The old name was a working name.
8. 2026-12-30 (Autumn): Arturo is a central collaborator. Design, scaffolding, solutions, taste and
   critique come from either of them.
9. 2026-12-30 (Autumn): when they disagree, the agent records both views and asks them; Autumn breaks
   a tie.
10. 2026-12-30 (Autumn): the author's agent merges, once CI is green, the review is answered and the
    person driving has seen it and said yes. Replaces "she merges in the UI".
11. 2026-12-30 (Autumn): two separate installs with separate data, keys and backups. Sharing later
    must stay possible.
12. 2026-12-30 (Autumn): Linux and Windows from the start. Windows development is native; Windows
    running is Docker Desktop with an updater like the board's.
13. 2026-12-30 (Autumn): models come through Nova, each install with its own key.
14. 2026-12-30 (Autumn): the 2026-12-28 mockups are superseded, so decision 4 no longer holds. A
    design session comes first.
15. 2026-12-30: chores moved from Make and bash into `tools/task` (Go) so they run on Windows. The
    Makefile only calls it.
16. 2026-12-30: `AGENTS.md` holds all the rules and `CLAUDE.md` imports it, because Pi and Claude Code
    must read the same thing. The house sheet splits them; this repo does not.
17. 2026-12-30: the name stays "Logbook" until a new one is chosen.
18. 2026-12-30 (Autumn): on Windows the app runs as a native `.exe`, not in Docker Desktop, which
    needs a signed-in user. This replaces the running part of decision 12. The board stays on Docker.
    Both builds are published by GitHub Actions, and both update from inside the app.
19. 2026-12-30 (Autumn): notifications use Web Push for both people, through `@autumnsgrove/shell`.
    No Telegram or other second channel for now. Location reminders are left for later: a web app
    cannot watch location in the background.
20. 2026-12-30 (Autumn): a working version first, today, with basic to-dos, install on both devices
    and updates from inside the app. Iterate from there.
21. 2026-12-30 (Autumn): the name stays Logbook. Closes the open question raised the same day.
22. 2026-12-30 (Arturo): yearly goals, OKR style. A goal for the year with a timeline and in-depth
    steps ("here is what I need to do to get to this objective"), and a way to log "I did a thing on
    this" so you can see where to go next. Optional: you can use it, nothing forces it.
23. 2026-12-30 (Arturo): the assistant is a light, interview-style helper, not an agent. A text box
    asks openly what you want to get done, you talk it through, and it asks follow-up questions.
    Like Lattice's Fireside editor: it organizes your own words and invents very little. There is
    not a lot of generated text, and it suggests rather than forces.
24. 2026-12-30 (Arturo): the dashboard is made of widgets you can move and add from inside the UI,
    with pinned items for things that must stay in front of you (his filing example) and tiers of
    stuff.
25. 2026-12-30 (Arturo): a monthly check-in, like the receipts in the Chick-fil-A app: a way to see
    what you have actually got done and check in.
26. 2026-12-30 (Arturo): motivation is a core need. Gamify it and give a reason why to do the thing.
27. 2026-12-30 (Autumn): autonomy. The assistant suggests, never acts: nothing is saved or changed
    without a tap, suggestions are optional, and anything done can be undone.
28. 2026-12-30 (Autumn): privacy. Everything may go to the model provider. No per-item keep-off
    switch.
29. 2026-12-30 (Autumn): cost. $5 a month per key. At the cap, model features stop until the next
    month; adding by hand always works.
30. 2026-12-30 (Autumn): offline. The app always works by hand. When the model is down or slow, what
    was typed is kept as a plain item, never lost.
31. 2026-12-30 (Arturo): a goal can carry a loop of activities in a category, where one activity
    leads into the next and loops back, rather than a streak.
32. 2026-12-30 (Arturo): every task gets an artificial weight (how intense or time sensitive it is)
    so important things sort up and are done on time. The guess is a suggestion, never forced, can
    be adjusted, can be tuned over time from the person's intent, and can be switched off.
33. 2026-12-30 (Autumn): pressing enter adds the task to the list. A decision model decides whether
    it needs more information; if it does, it opens an interview-style details step like Lattice's
    Fireside editor. Details can always be added later from the task.
34. 2026-12-30 (Autumn): to-dos, habits and last done look different from one another. The more fun
    they look, the better it feels to use.
35. 2026-12-30 (Arturo): no progress bars on life goals. People and goals change all the time, and
    scoring progress can feel intrusive.
36. 2026-12-30 (Autumn, with Arturo): opening the app offers an optional mood check-in, 1 to 5 with
    half steps. A higher mood suggests easy things to do, and the mood history is a wellbeing data
    point.
37. 2026-12-30 (Arturo): the dashboard opens with the most pertinent information right now. A quiet
    day stays simple and chill; first things first, like drink water and brush teeth, come early.
38. 2026-12-30 (Autumn): notifications are welcome when they make you feel good about yourself.
39. 2026-12-30 (Autumn): goal boards for each coding project, alongside day-to-day chores.
40. 2026-12-30 (Autumn and Arturo): the look takes after the Orra dashboard by Vlad Polishchuk (seen
    on @theuinspo): calm cards and chips, a bold mixed-weight headline, two gradient stat cards for
    the headline things, status rows with weights. The whole look and vibe.
41. 2026-12-30 (Autumn and Arturo): both themes, light and dark. Arturo prefers light, Autumn dark.
42. 2026-12-30 (Autumn): the icon is two faded log entries with the newest one ticked off and taking
    off as an arrow, indigo on a dark ground. An arrow was Arturo's suggestion. (31 to 41 are the
    design session's entries.)
43. 2026-12-30 (Autumn): the mood check-in is a slider from 1 to 5 with half steps, not a row of
    buttons.
44. 2026-12-30 (Autumn): icons come from Lucide.
45. 2026-12-30 (Autumn and Arturo): the app is fully navigable. The bottom tab bar felt strange to
    both, so phones use a floating dock instead: Today, To-dos, Goals, Check-in, and a round Mood
    button at the right end. To-dos carries a switch for To-dos, Habits and Last done. A settings
    button sits in each main header, and widget headers open their full pages. The desktop keeps
    its left rail.
46. 2026-12-30 (Autumn): the mood check-in can be brought back on demand by tapping the mood chip on
    Today or the round Mood button in the dock.
47. 2026-12-30 (Arturo): the app can be themed with an accent color, picked in settings; the whole
    app follows it. Ink is the default.
48. 2026-12-30 (Autumn): the round Mood button sits at the right end of the dock. Its face starts
    blank, with no mouth; a good rating (4 and up) gets a smile, a low one (2.5 and down) a frown,
    and in between it stays blank. The face previews live while sliding the mood check-in.
49. 2026-12-31 (Autumn): while both build together, Autumn takes the backend, the install on her
    board and `web/src/lib/api.ts`; Arturo takes the Windows install and the frontend screens. Only
    Autumn edits `api.ts`: each endpoint lands in the same pull request as its typed function there
    and its shape in `docs/API.md`. The frontend asks for a backend change with an issue.
50. 2026-12-31 (Autumn): GitHub Issues are the shared task list and a GitHub Project called Logbook
    is the kanban view (Backlog, Ready, In progress, In review, Done). One issue per piece, one pull
    request, and `Closes #<n>` in the pull request body. The owner is the assignee; the area is a
    label (`backend`, `frontend`, `infra`, `docs`).
51. 2026-12-31 (Autumn): build the whole interface from the 2026-12-30 mockups now, with the
    backend it needs, as one piece. For this piece it crosses the split in decision 49.
52. 2026-12-31 (the agent, for Autumn and Arturo to overrule): until Nova is connected, the helper
    is plain rules on the device (`web/src/lib/assist.ts`). It only suggests (decision 27), and
    settings say that no model is set up.
53. 2026-12-31 (the agent, to overrule): muted text, amber and green are a shade darker than the
    mockups, so that small text passes the accessibility contrast check.
54. 2026-12-31 (the agent, to overrule): the good-news notification (decision 38) is at most one a
    day, from 17:00 in the phone's time zone, outside quiet hours, only with reminders on and
    something done this week. Reminders are off until you turn them on.
55. 2026-12-31 (Autumn): build all the backend for the assistant, as a pull request stacked on the
    interface.
56. 2026-12-31 (the agent, to overrule): `typesafe/jev-1.16` judges weight and whether to ask, and
    `openai/gpt-6-luna` runs the interview. Both were tried with made-up to-dos; a second chat model
    tried, `anthropic/claude-haiku-5.5`, lost dates.
57. 2026-12-31 (the agent, to overrule): only providers with zero data retention are asked, though
    decision 28 allows any. `LOGBOOK_MODEL_ZDR=false` opens it up.
58. 2026-12-31 (the agent, to overrule): the helper has no tools and no agent loop (decision 23), no
    embeddings, and writes nothing. Its drafts are held to the person's own words, and settings has a
    switch to turn it off. This replaces the stand-in of decision 52 when a key is set.
59. 2027-01-01 (Autumn): the interview uses the latest DeepSeek model, today
    `deepseek/deepseek-v4.1-flash-1214`. This replaces the chat model in decision 56. DeepSeek offers
    no decision model, so `typesafe/jev-1.16` still judges weight and whether to ask.
60. 2027-01-01 (Autumn): dates are read on the device from your own words, never taken from a model.
61. 2027-01-01 (Autumn): the weighting prompt is scored against the synthetic case set in
    `bench/weighting` (dev and holdout), and a new wording is promoted only when both splits improve.
    The first promoted wording is v4 (`docs/BENCH.md`).
62. 2027-01-01 (Autumn): a third deployment, the hosted copy for Matt, in this repo: a Cloudflare
    Worker with D1 in Autumn's account, and a second implementation of `docs/API.md` in TypeScript
    rather than a port of the Go backend. Matt has no always-on machine and is not a developer, so
    nothing of his can host it. He gets his own data, login and address, never Autumn's logbook. The
    installs on a machine stay loopback, `tailscale serve` and no accounts (`docs/HOSTED.md`).
63. 2027-01-01 (Autumn): the hosted copy's login is one password field, no username. A
    PBKDF2-SHA256 hash through WebCrypto in a Worker secret, and a one-year cookie carrying an opaque
    session token whose D1 row is what revokes it. Rate-limited, with the same-origin check kept on
    state-changing requests.
64. 2027-01-01 (Autumn): the hosted copy lives on a custom hostname in Autumn's Cloudflare zone,
    every Cloudflare step goes through the `cf` CLI, and GitHub Actions deploys the Worker on each
    merge to `main`. Its model key is Autumn's, separate from the board's, with its own monthly cap.
    Backups are a nightly Cron Trigger export to R2; D1 Time Travel is a second line, not the backup.
65. 2027-01-01 (Autumn): the hosted copy's first build is complete: push notifications and the model
    helper included. The helper calls OpenRouter directly from the Worker, no Nova and no Lyra, and
    stays a helper with no tools and no agent loop (decisions 23 and 58).
66. 2027-01-01 (Autumn): the hosted copy's login stays a small implementation of its own rather than
    Better Auth. It is one password field with no sign-up, so most of Better Auth's surface would be
    switched off, and what is left to own is small enough to test. Only the derived password hash is
    ever stored.
67. 2027-01-02 (the agent, for Autumn to overrule): the hosted copy's Worker is a `wrangler.jsonc`
    project, deployed and run locally with wrangler, because #42 asks for that and `cf` wants another
    config format. The steps a person runs stay `cf` (decision 64). `cf` has no command for a Worker's
    custom domain, so the deploy attaches it. The Worker's name, the database's name and id and the
    hostname are repository secrets that `go run ./tools/task worker-deploy-config` fills in, so none
    of them is in the repo. The `workers.dev` address and preview addresses are off.
68. 2027-01-02 (the agent, for Autumn to overrule): details of the hosted login that the plan left
    open. The app's files are public, because they hold no data and draw the sign-in screen; every
    `/api` route but the login is guarded. D1 keeps a SHA-256 digest of each session token, so a copy
    of the database (a backup) signs nobody in. The password hash uses 100,000 PBKDF2 rounds, the
    most the Workers runtime allows, so the script asks for at least 12 characters. Password tries
    are counted in D1: five per address (an IPv6 /64 counts as one) and fifty in all, each 15
    minutes. Plain http is redirected to https and browsers are told to stay there. The app learns
    that it is the hosted copy from `hosted` in `GET /api/update`, not from `GET /api/me`, so the
    board is never asked for a route it does not have.
69. 2027-01-02 (the agent, for Autumn to overrule): how the hosted copy's data endpoints differ
    underneath. D1 has no interactive transactions, so writes that must land together go in one
    batch and an edit writes only the columns that were sent. Times are written with all nine
    fraction digits, where the board trims trailing zeros; both are the same RFC 3339. The check and
    apply update routes answer 409 with a sentence, since nothing can be applied from inside. What is
    not built yet (backups, notifications, the model helper) answers like an install without it, so
    the app hides it. The board's browser journeys also run against the Worker
    (`go run ./tools/task e2e-hosted`, over local HTTPS), so the two backends cannot drift apart
    unnoticed.
70. 2027-01-02 (the agent, for Autumn to overrule): details of the hosted backup. A Worker cannot
    ask D1 for an export without an account token, so it writes the SQL itself through its binding:
    the schema (with the migration record, so a restored copy is not migrated twice), every row from
    one batch, and the indexes. Sessions and password-try counts are left out. One file a day at
    08:20 UTC, newest 30 kept, counted only after it reads back with the same size and SHA-256; a
    file that does not is deleted. A database with no tables is refused. Restoring loads the file
    with `wrangler d1 execute --file`, the one step `cf` has no command for. Nothing alerts on a
    failed night beyond the Worker's logs (turned on for this) and the date in Settings.
71. 2027-01-02 (the agent, for Autumn to overrule): hosted notifications are a port of
    `shared-shell/webpush` to WebCrypto, checked against the RFC 8291 example, with no new library.
    The Worker secret is `private.public`, because WebCrypto cannot derive the public half, so it is
    not interchangeable with the board's key. A Cron Trigger every quarter hour applies the board's
    nudge rules (decision 54), so a notification can be up to 15 minutes later than the board's.
