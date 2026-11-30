# Dashboard Reporter

A custom Playwright reporter that writes the results of a test run as **one HTML file** (`dashboard-report/index.html`). The file has no outside CSS or JavaScript and screenshots are embedded in it, so you can open it straight from disk, email it or keep it as a CI artifact.

It runs **next to** Playwright's own HTML report, not instead of it.

- [Quick start](#quick-start)
- [What the dashboard shows](#what-the-dashboard-shows)
- [Options](#options)
- [Owners and areas](#owners-and-areas)
- [History and comparison](#history-and-comparison)
- [Live view](#live-view)
- [CI bundle](#ci-bundle)
- [Notifications](#notifications)
- [GitHub Actions](#github-actions)
- [Troubleshooting](#troubleshooting)

---

## Quick start

It is already set up in [playwright.config.ts](../playwright.config.ts). Run your tests as usual:

```bash
npx playwright test
```

When the run ends, the console prints:

```
  Dashboard report: dashboard-report\index.html
```

Open that file in a browser. That's all.

To add it to another project, copy `reporters/dashboard-reporter.ts` across and register it:

```ts
// playwright.config.ts
reporter: [
  ['list'],
  ['html', { open: 'never' }],
  ['./reporters/dashboard-reporter.ts', { title: 'My Test Dashboard' }],
],
```

It needs only `@playwright/test` (version 1.45 or newer) and Node 18 or newer. Email is the one feature that needs an extra package (see [Email](#email)).

---

## What the dashboard shows

| Section | What it tells you |
|---|---|
| **Summary cards** | Total, passed, failed, flaky, skipped, pass rate and duration, with the change since the last run. Click a card to filter the test list. |
| **Results** | Donut chart of the outcomes. |
| **Trend** | One bar per run for the last 20 runs, plus a line for run duration. |
| **Changes since last run** | Tests that are newly failing, fixed, slower, new or removed. |
| **Most unstable tests** | Tests that failed or were flaky in recent runs, with a block per run. |
| **Top failure reasons** | Failures grouped by error message: 10 tests broken by one locator show up as one row. |
| **Slowest tests** | The 8 longest tests of this run. |
| **By spec file / Ownership** | Results per spec file, per owner and per area. |
| **Tests** | Every test: filter by status, search (press `/`), group, sort. Open a test to see its errors, steps, screenshots, video, trace, console output and history. Each retry has its own tab. |
| **Environment** | Playwright, Node, OS, workers, retries, and branch, commit and build link on CI. |

Buttons at the top:

- **Copy re-run failed:** copies `npx playwright test file:line …` for the failed tests only.
- **Export CSV:** downloads every test with its outcome, duration, owner, history and first error.
- **Theme:** switches between light and dark.

Filters are kept in the address (`#s=failed&q=login`), so a copied link opens the same view.

**Status meanings**

| Status | Meaning |
|---|---|
| passed | Passed on the first attempt |
| failed | Failed on every attempt |
| flaky | Failed first, then passed on a retry |
| skipped | Skipped (`test.skip`, `test.fixme`, or never ran) |
| running / pending | Only during a run, in the [live view](#live-view) |

The **pass rate** is (passed + flaky) ÷ (tests that were not skipped).

---

## Options

Pass options as the second item of the reporter entry. Every option is optional.

```ts
['./reporters/dashboard-reporter.ts', {
  outputFile: 'dashboard-report/index.html',
  title: 'BACS Playwright Dashboard',
  live: true,
  bundle: !!process.env.CI,
  owners: { 'tests/login*': 'team-auth' },
  notify: { when: 'failure' },
}],
```

| Option | Default | What it does |
|---|---|---|
| `outputFile` | `dashboard-report/index.html` | Where the HTML file is written. `history.json` goes in the same folder. |
| `title` | `Playwright Test Dashboard` | Heading of the page and of notifications. |
| `embedImages` | `true` | Embeds screenshots in the HTML file. |
| `maxEmbedSizeMB` | `2` | Larger images are linked, not embedded. |
| `history` | `true` | Keeps past runs for the trend, per-test history and comparison. |
| `historyLimit` | `20` | How many runs to keep. |
| `live` | `true` | Rewrites the report during the run. |
| `liveIntervalMs` | `2000` | How often the live report is rewritten. |
| `bundle` | `false` | Copies traces, videos and other linked files into the report folder. |
| `zip` | same as `bundle` | Zips the report folder when the run ends. |
| `zipFile` | `<report folder>.zip` | Where the zip is written. |
| `owners` | `{}` | File path pattern → owner. |
| `areas` | `{}` | File path pattern → area or feature. |
| `notify` | `{}` | Messages sent when the run ends. |

---

## Owners and areas

Give tests an owner (a person or team) and an area (a feature) to see which team or feature is failing. Use **Group → Owner / Area** in the test list, or the **Ownership** card.

Three ways to set them. The first one found wins.

**1. Annotation on the test**

```ts
test('add employee', {
  annotation: [
    { type: 'owner', description: 'team-hr' },
    { type: 'area', description: 'pim' },
  ],
}, async ({ page }) => { /* ... */ });
```

Also accepted: `team` for owner, `feature` or `component` for area.

**2. Tag on the test**

```ts
test('login works', { tag: ['@owner:team-auth', '@area:login'] }, async ({ page }) => { /* ... */ });
```

**3. File path pattern in the config**

```ts
owners: { 'tests/test13*': 'team-pom', 'tests/**/admin/**': 'team-admin' },
areas:  { 'tests/*locators*': 'locators' },
```

- `*` matches within one folder, `**` across folders.
- A pattern without `*` matches as a prefix: `'tests/admin/'` covers everything under that folder.
- Patterns can be written from the project folder (`tests/login*`) or from `testDir` (`login*`).

---

## History and comparison

After every run, the reporter adds the run to `dashboard-report/history.json`. From the **second** run on you get:

- **Trend chart** of the last runs
- **Change since the last run** on each summary card
- **Changes since last run:** newly failing, fixed, slower (more than 1.5× and over 1 second longer), new and removed tests
- **History blocks** in each test row and a **History** tab in each test
- **Most unstable tests**, and the **Least stable** sort

Tests are matched across runs by Playwright's test ID, which comes from the project, file and test title. **Renaming a test or moving it to another file starts its history over.**

To reset the history, delete `dashboard-report/history.json`.

Runs where no test executed, such as `npx playwright test --list`, are not saved to the history.

---

## Live view

With `live: true` the report is written as soon as the run starts and then updated every 2 seconds:

1. Start the run: `npx playwright test`
2. Open `dashboard-report/index.html` in a browser
3. The page shows a progress bar and refreshes itself every 3 seconds. Tests you have opened stay open and the scroll position is kept. It does not refresh while you type in the search box.
4. When the run ends, the page shows the final report and stops refreshing.

---

## CI bundle

Screenshots are always inside the HTML file. Traces and videos are too big for that, so by default they are **links** into `test-results/`. Those links break once the HTML file is copied somewhere else.

With `bundle: true`:

- Traces, videos and other linked files are copied into `dashboard-report/attachments/`, and the links point there.
- The folder is zipped to `dashboard-report.zip` (turn off with `zip: false`).
- Unzip it anywhere and every link works.

To open a trace, copy the command shown next to it in the report:

```bash
npx playwright show-trace "dashboard-report/attachments/1a2b3c4d5e-trace.zip"
```

or drag the file onto <https://trace.playwright.dev>.

The project config turns bundling on only on CI: `bundle: !!process.env.CI`.

---

## Notifications

When the run ends, the reporter can send a summary to:

- Slack
- Microsoft Teams
- any URL that accepts JSON
- email

Each summary has the counts, pass rate, duration, the changes since the last run, the failed tests with their first error line, and a link to the report.

**Keep webhook URLs and passwords out of the config.** Set them as environment variables. Each value can also be given in `notify` in the config.

| Channel | Environment variable | `notify` option |
|---|---|---|
| Slack | `DASHBOARD_SLACK_WEBHOOK` | `slackWebhookUrl` |
| Teams | `DASHBOARD_TEAMS_WEBHOOK` | `teamsWebhookUrl` |
| Any JSON webhook | `DASHBOARD_WEBHOOK` | `webhookUrl` |
| Email to | `DASHBOARD_EMAIL_TO` | `email.to` |
| Email from | `DASHBOARD_EMAIL_FROM` | `email.from` |
| SMTP server | `DASHBOARD_SMTP_URL` | `email.smtp` |
| Link in messages | `DASHBOARD_REPORT_URL` | `reportUrl` |

The link defaults to the GitHub Actions run page when running there.

**When to send**

```ts
notify: { when: 'failure' }   // 'always' (default) | 'failure' | 'never'
```

If a message cannot be sent, the console shows `[dashboard] Slack notification failed: …` and the test run is not affected.

### Slack

1. In Slack, create an app with an **Incoming Webhook** for your channel and copy its URL.
2. Set it before the run:

   ```powershell
   $env:DASHBOARD_SLACK_WEBHOOK = "https://hooks.slack.com/services/..."
   npx playwright test
   ```

### Microsoft Teams

1. In the Teams channel, open **Workflows** and choose the template **"Post to a channel when a webhook request is received"**. Copy the URL it gives you.
2. Set `DASHBOARD_TEAMS_WEBHOOK` to that URL.

The message is an Adaptive Card. The older "Incoming Webhook" connector is being retired by Microsoft, so use Workflows.

### Any webhook

`DASHBOARD_WEBHOOK` receives a `POST` with a JSON body such as:

```json
{
  "title": "BACS Playwright Dashboard", "ok": false, "status": "failed",
  "passed": 12, "failed": 1, "flaky": 0, "skipped": 2, "passRate": 92.3,
  "duration": "1m 5s", "newlyFailing": 1, "fixed": 0,
  "branch": "main", "commit": "a1b2c3d", "reportUrl": "https://...",
  "failures": [{ "test": "login.spec.ts:12 › login works", "owner": "team-auth", "error": "Error: expect(...)" }]
}
```

### Email

Email needs one extra package:

```bash
npm i -D nodemailer
```

Then set:

```powershell
$env:DASHBOARD_EMAIL_TO   = "qa-team@example.com"
$env:DASHBOARD_EMAIL_FROM = "playwright@example.com"
$env:DASHBOARD_SMTP_URL   = "smtps://user:password@smtp.example.com:465"
```

The dashboard HTML file is attached to the email. To leave it out, set `email: { attachReport: false }`. You can also set `email.subject`.

---

## GitHub Actions

[.github/workflows/playwright.yml](../.github/workflows/playwright.yml) is already set up to:

- **Restore and save `history.json`** with the Actions cache, so the trend and comparison work across CI runs. The history is kept per branch, and a new branch starts from another branch's history.
- **Pass the Slack and Teams webhooks** from repository secrets.
- **Upload `dashboard-report/`** as an artifact named `dashboard-report`. Download it from the run page and open `index.html`.

To turn on Slack or Teams messages from CI, add the secret in GitHub under **Settings → Secrets and variables → Actions**:

- `DASHBOARD_SLACK_WEBHOOK`
- `DASHBOARD_TEAMS_WEBHOOK`

For email, add the email secrets the same way and pass them to the **Run Playwright tests** step under `env:`.

---

## Troubleshooting

**I don't see a "Dashboard report" line in the console.**
Check that the reporter is in the `reporter` list in `playwright.config.ts`, and that the path `./reporters/dashboard-reporter.ts` is right from the config file.

**The trend and "Changes since last run" are empty.**
They need at least two runs with the same `outputFile`. On CI they also need the history cache steps.

**Video or trace links don't open.**
Without `bundle: true` they point into `test-results/`. Playwright clears that folder at the start of every run, and the links break once the HTML file is moved. Use `bundle: true`, or open the report from the project folder right after the run.

**Failed tests on a retry have no screenshot.**
This project uses `screenshot: 'on-first-failure'`, which saves one only for the first failed attempt. Use `'only-on-failure'` to get one for every failed attempt.

**A test's history started over.**
The test was renamed, moved to another file or project, or `history.json` was deleted.

**Email: "nodemailer is not installed".**
Run `npm i -D nodemailer` in the project folder.

**The HTML file is very large.**
Screenshots are embedded. Lower `maxEmbedSizeMB` or set `embedImages: false` to link them instead.
