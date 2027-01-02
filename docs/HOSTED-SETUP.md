# Setting up the hosted copy

The checklist for Autumn: everything that needs the Cloudflare account, for the copy in
`docs/HOSTED.md`. No agent has run these. The commands are `cf` 1.4 (`npm install -g cf`), checked
with `--help` and `--dry-run` only.

Nothing here goes in the repo. The names, ids and hostname live in this repository's Actions secrets.
Each later slice adds its own steps below, in the order to do them.

## 1. Sign in and find your ids
    cf auth login
    cf accounts list                      # the account id
    cf zones list --name example.test     # your zone's id

Replace `example.test` with your zone, here and below.

## 2. Create the database
    cf d1 create --name <database name>

Keep the `uuid` it prints. The tables are created by the deploy, from `worker/migrations/`.

Make the bucket for the nightly backups in the same sitting:

    cf r2 buckets create --name <bucket name>

The Worker writes to it through its own binding, so the backups need no token or key of their own.
Leave the bucket private: no custom domain and no `r2.dev` address.

## 3. Make the deploy token
Look up the three permission group ids:

    cf accounts tokens permission-groups list --name "Workers%20Scripts%20Write"
    cf accounts tokens permission-groups list --name "D1%20Write"
    cf accounts tokens permission-groups list --name "Workers%20Routes%20Write"
    cf accounts tokens permission-groups list --name "Workers%20R2%20Storage%20Write"

Then make a token scoped to your account and the one zone:

    cf accounts tokens create --name logbook-hosted-deploy --policies '[
      {"effect":"allow","permission_groups":[{"id":"<scripts id>"},{"id":"<d1 id>"},{"id":"<r2 id>"}],
       "resources":{"com.cloudflare.api.account.<account id>":"*"}},
      {"effect":"allow","permission_groups":[{"id":"<routes id>"}],
       "resources":{"com.cloudflare.api.account.zone.<zone id>":"*"}}
    ]'

It prints the token value once. This set of permissions has not been tried: if the deploy reports a
permission error, add the group it names to the token.

## 4. Give GitHub the values
Each command asks for the value, so nothing lands in your shell history.

    gh secret set CLOUDFLARE_ACCOUNT_ID
    gh secret set LOGBOOK_WORKER_NAME     # a name you choose for the Worker
    gh secret set LOGBOOK_D1_NAME         # the database name from step 2
    gh secret set LOGBOOK_D1_ID           # its uuid
    gh secret set LOGBOOK_HOSTNAME        # such as logbook.example.test
    gh secret set LOGBOOK_R2_BUCKET       # the bucket name from step 2
    gh secret set CLOUDFLARE_API_TOKEN    # last: this one turns deploys on

## 5. Deploy
    gh workflow run worker-deploy.yml
    gh run watch

The same workflow runs on every merge to `main`. It applies new migrations, deploys the Worker and
attaches the hostname. `cf` has no command for a Worker's custom domain, so the deploy does it from
`LOGBOOK_HOSTNAME`. The hostname must not already have a CNAME record. Its certificate appears in
public Certificate Transparency logs, so treat the name as findable, not secret.

Check it:

    curl -s https://<hostname>/healthz

That answers `{"status":"ok","version":"r..."}`.

## 6. Give it Matt's password
Do this after the first deploy, which creates the Worker. Matt picks the password with you and types
it into the script (twice, at least 12 characters, never shown). Only the hash leaves your machine.
It needs Node 22.18 or newer.

    cf workers secrets update LOGBOOK_PASSWORD_HASH --worker <worker name> --type secret_text \
      --text "$(node worker/scripts/hash-password.mjs)"

Then open `https://<hostname>` and sign in.

- **Error 1102 when signing in** means the password check went over the CPU limit. It takes more
  than the 10 ms a request gets on Workers Free, which Cloudflare tolerates now and then but does
  not promise. Workers Paid ($5 a month) settles it.
- **Changing the password:** run the command again. Browsers already signed in stay signed in.
- **Signing every browser out:** `cf d1 query <database uuid> --sql "DELETE FROM sessions"`.
- The Worker limits password tries itself. A Cloudflare rate-limiting rule on `POST /api/login` is
  an optional second layer.

## 7. Drill a restore before Matt puts anything real in
The Worker backs up every night at 08:20 UTC. The morning after the first deploy, **Settings** shows
the time of the last good backup. A restore goes into a **scratch** database, never over his.

    cf r2 objects list --bucket-name <bucket name> --prefix db/
    cf r2 objects get db/logbook-<date>.sql --bucket-name <bucket name> --text > restore.sql
    head -n 1 restore.sql                  # starts with: CREATE TABLE
    cf d1 create --name logbook-scratch    # keep its uuid

`cf` has no command that loads a SQL file, so this one step uses the wrangler that is in `worker/`,
signed in with `pnpm exec wrangler login`:

    cd worker
    printf '{"name":"scratch","d1_databases":[{"binding":"SCRATCH",
      "database_name":"logbook-scratch","database_id":"<scratch uuid>"}]}' > ../scratch.jsonc
    pnpm exec wrangler d1 execute SCRATCH --remote -c ../scratch.jsonc --file ../restore.sql

Compare what came back with what you expect, then remove the scratch copy and the file, which holds
everything Matt has typed:

    cf d1 query <scratch uuid> --sql "SELECT count(*) FROM todos"
    cf d1 delete <scratch uuid>
    rm ../restore.sql ../scratch.jsonc

- **A real restore** is the same load into a **new** database, then point `LOGBOOK_D1_NAME` and
  `LOGBOOK_D1_ID` at it and deploy. The old one stays until you are sure. Everyone signs in again.
- **A night that fails** shows in the Worker's logs and leaves the time in Settings where it was.
  Look at that time now and then: nothing sends an alert.
- **D1 Time Travel** (7 days on Workers Free, 30 on Paid; `cf d1 time-travel`) is a second line, not
  the backup: it restores in place and goes when the database does.

## 8. Turn notifications on
Make this copy its own key. It is not the board's.

    cf workers secrets update LOGBOOK_VAPID_KEY --worker <worker name> --type secret_text \
      --text "$(node worker/scripts/vapid-key.mjs)"

**A new key ends every phone's subscription**: after changing it, turn notifications off and on again
on the phone. The two schedules (the nightly backup, and the quarter-hourly look at whether today's
notification is due) come from `worker/wrangler.jsonc` and are set by every deploy. `cf` has no
command to run for them.

## 9. Matt's iPhone
An iPhone only sends notifications to an app on the Home Screen.

1. In Safari open `https://<hostname>`, sign in, then **Share** and **Add to Home Screen**.
2. Open Logbook from the Home Screen (sign in again there), go to **Settings**, turn **Reminders** on,
   then **Turn on notifications** and allow them.
3. **Send a test notification** and check it arrives with the phone locked. This is the proof that
   has not been done: nothing here has reached a real phone.
4. One notification a day at most, from 17:00 his time, outside quiet hours, and only in a week where
   something got done. Nothing done means nothing sent.

After a deploy, close the app completely and open it **twice** before the new version shows.

## Try it on your own machine first
No account is needed:

    go run ./tools/task web
    cd worker
    pnpm run migrate:local
    cp .dev.vars.example .dev.vars        # then put a throwaway password's hash in it
    pnpm run dev                          # http://localhost:8787
