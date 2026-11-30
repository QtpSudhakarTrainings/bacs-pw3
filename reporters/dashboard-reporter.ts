/**
 * Dashboard Reporter
 * ------------------
 * A custom Playwright reporter that writes ONE self-contained HTML file
 * (no external CSS/JS, screenshots embedded) with a dashboard of the run.
 *
 * Features
 *  - KPIs, donut, trend, slowest tests, top failure reasons, per-file breakdown
 *  - Per-test history (last N runs) and "most unstable tests"
 *  - "Changes since last run": newly failing, fixed, slower, new and removed tests
 *  - Owner / area grouping (annotations, @owner:x / @area:x tags, or path patterns)
 *  - Live view: the page refreshes itself while the run is in progress
 *  - Bundle mode for CI: copies traces/videos next to the report and zips it all
 *  - Notifications when the run ends: Slack, Microsoft Teams, any webhook, email
 *
 * Usage in playwright.config.ts:
 *   reporter: [
 *     ['./reporters/dashboard-reporter.ts', {
 *       outputFile: 'dashboard-report/index.html',
 *       title: 'My Test Dashboard',
 *       bundle: !!process.env.CI,
 *       owners: { 'tests/login*': 'team-auth' },
 *       notify: { when: 'failure' },   // webhooks come from env vars, see NotifyOptions
 *     }],
 *   ]
 */
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as zlib from 'zlib';
import * as crypto from 'crypto';
import { createRequire } from 'module';
import type {
  Reporter,
  FullConfig,
  Suite,
  TestCase,
  TestResult,
  TestStep,
  FullResult,
} from '@playwright/test/reporter';

export interface NotifyOptions {
  /** 'always' (default), 'failure' (only when the run failed) or 'never' */
  when?: 'always' | 'failure' | 'never';
  /** Slack incoming-webhook URL. Env: DASHBOARD_SLACK_WEBHOOK */
  slackWebhookUrl?: string;
  /** Teams Workflows ("Post to a channel when a webhook request is received") URL. Env: DASHBOARD_TEAMS_WEBHOOK */
  teamsWebhookUrl?: string;
  /** Any URL that receives the run summary as JSON. Env: DASHBOARD_WEBHOOK */
  webhookUrl?: string;
  /**
   * Email through SMTP. Needs `npm i -D nodemailer`.
   * Env: DASHBOARD_EMAIL_TO, DASHBOARD_EMAIL_FROM, DASHBOARD_SMTP_URL (e.g. smtps://user:pass@smtp.host:465)
   */
  email?: {
    to?: string | string[];
    from?: string;
    subject?: string;
    /** nodemailer transport: a connection URL or an options object */
    smtp?: string | Record<string, unknown>;
    /** Attach the dashboard HTML file to the email. Default: true */
    attachReport?: boolean;
  };
  /** Link put in the messages (e.g. where CI publishes the report). Env: DASHBOARD_REPORT_URL. Defaults to the GitHub Actions run page. */
  reportUrl?: string;
}

export interface DashboardReporterOptions {
  /** Where the HTML file is written. Default: dashboard-report/index.html */
  outputFile?: string;
  /** Title shown at the top of the dashboard. */
  title?: string;
  /** Embed image attachments (screenshots) as base64 so the file stands alone. Default: true */
  embedImages?: boolean;
  /** Images bigger than this are linked instead of embedded. Default: 2 MB */
  maxEmbedSizeMB?: number;
  /** Keep a history of past runs (trend, per-test history, comparison). Default: true */
  history?: boolean;
  /** How many runs the history keeps. Default: 20 */
  historyLimit?: number;
  /** Rewrite the report while tests run; the open page refreshes itself. Default: true */
  live?: boolean;
  /** How often the live report is rewritten. Default: 2000 ms */
  liveIntervalMs?: number;
  /** Copy traces, videos and other linked files into the report folder. Default: false */
  bundle?: boolean;
  /** Zip the report folder when the run ends. Default: same as `bundle` */
  zip?: boolean;
  /** Path of the zip. Default: <report folder>.zip */
  zipFile?: string;
  /** Map of spec path pattern -> owner, e.g. { 'tests/login*': 'team-auth' }. `*` and `**` are supported. */
  owners?: Record<string, string>;
  /** Map of spec path pattern -> area/feature. */
  areas?: Record<string, string>;
  /** Messages sent when the run ends. */
  notify?: NotifyOptions;
}

const OUTCOME_CODE = { passed: 'p', failed: 'f', flaky: 'k', skipped: 's' } as const;
type FinalOutcome = keyof typeof OUTCOME_CODE;
type Outcome = FinalOutcome | 'running' | 'pending';
type HistCode = (typeof OUTCOME_CODE)[FinalOutcome];
type Counts = Record<Outcome, number>;

interface StepData {
  title: string;
  category: string;
  duration: number;
  error?: string;
  steps: StepData[];
}

interface AttachmentData {
  name: string;
  contentType: string;
  /** data: URI (embedded) or a path relative to the HTML file */
  src?: string;
  /** small text bodies are inlined */
  text?: string;
  /** path relative to the project root, used in the show-trace command */
  cliPath?: string;
  kind: 'image' | 'video' | 'trace' | 'text' | 'other';
}

interface AttemptData {
  retry: number;
  status: TestResult['status'];
  duration: number;
  startTime: string;
  workerIndex: number;
  errors: { message: string; stack?: string; snippet?: string; location?: string }[];
  steps: StepData[];
  stdout: string;
  stderr: string;
  attachments: AttachmentData[];
}

interface TestData {
  id: string;
  title: string;
  describePath: string[];
  file: string;
  line: number;
  project: string;
  tags: string[];
  owner?: string;
  area?: string;
  annotations: { type: string; description?: string }[];
  outcome: Outcome;
  duration: number;
  attempts: AttemptData[];
  /** this test in earlier runs, oldest first, aligned with ReportData.prevRuns: [outcome code, duration] or null */
  hist: ([HistCode, number] | null)[];
}

interface RunSummary {
  startTime: string;
  duration: number;
  status: string;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
}

interface HistoryEntry extends RunSummary {
  /** test id -> [outcome code, duration ms, readable name] */
  tests?: Record<string, [HistCode, number, string]>;
}

interface Changes {
  prevStartTime: string;
  prevCounts: Pick<Counts, FinalOutcome>;
  newlyFailing: string[];
  fixed: string[];
  newTests: string[];
  removed: string[];
  slower: { id: string; before: number; after: number }[];
}

interface ReportData {
  run: {
    title: string;
    status: string;
    live: boolean;
    startTime: string;
    duration: number;
    counts: Counts;
    total: number;
    env: ReturnType<DashboardReporter['env']>;
  };
  tests: TestData[];
  changes: Changes | null;
  history: RunSummary[];
  prevRuns: string[];
}

const ANSI = /\u001b\[[0-9;]*m/g;
const stripAnsi = (s = '') => s.replace(ANSI, '');
const slash = (p: string) => p.replace(/\\/g, '/');
const fmtMs = (ms: number) => {
  if (ms < 1000) return Math.round(ms) + 'ms';
  const s = ms / 1000;
  if (s < 60) return s.toFixed(1) + 's';
  return Math.floor(s / 60) + 'm ' + Math.round(s % 60) + 's';
};

function globToRegExp(pattern: string): RegExp {
  const p = slash(pattern);
  if (!/[*?]/.test(p)) return new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&'));
  const re = p
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '\u0000')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/\u0000/g, '.*');
  return new RegExp('^' + re + '$');
}

export default class DashboardReporter implements Reporter {
  private options: Required<Omit<DashboardReporterOptions, 'notify' | 'zipFile'>> & {
    notify: NotifyOptions;
    zipFile: string;
  };
  private config!: FullConfig;
  private rootSuite!: Suite;
  private startTime = new Date();
  private outFile: string;
  private outDir: string;
  private dataDir: string;
  private prevHistory: HistoryEntry[] = [];
  private running = new Set<string>();
  private finished = new WeakSet<TestResult>();
  private liveTimer?: ReturnType<typeof setTimeout>;
  private ended = false;

  constructor(options: DashboardReporterOptions = {}) {
    const outputFile = options.outputFile ?? 'dashboard-report/index.html';
    this.outFile = path.resolve(outputFile);
    this.outDir = path.dirname(this.outFile);
    this.dataDir = path.join(this.outDir, 'attachments');
    const bundle = options.bundle ?? false;
    this.options = {
      outputFile,
      title: options.title ?? 'Playwright Test Dashboard',
      embedImages: options.embedImages ?? true,
      maxEmbedSizeMB: options.maxEmbedSizeMB ?? 2,
      history: options.history ?? true,
      historyLimit: Math.max(2, options.historyLimit ?? 20),
      live: options.live ?? true,
      liveIntervalMs: options.liveIntervalMs ?? 2000,
      bundle,
      zip: options.zip ?? bundle,
      zipFile: path.resolve(options.zipFile ?? this.outDir + '.zip'),
      owners: options.owners ?? {},
      areas: options.areas ?? {},
      notify: options.notify ?? {},
    };
  }

  printsToStdio(): boolean {
    return false; // let the list/line reporter own the console
  }

  onBegin(config: FullConfig, suite: Suite): void {
    this.config = config;
    this.rootSuite = suite;
    this.startTime = new Date();
    this.prevHistory = this.options.history ? this.readHistory() : [];
    if (this.options.bundle) fs.rmSync(this.dataDir, { recursive: true, force: true });
    if (this.options.live) this.safely('live update', () => this.writeHtml(this.buildData(null)));
  }

  onTestBegin(test: TestCase): void {
    this.running.add(test.id);
    this.scheduleLive();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.finished.add(result);
    this.running.delete(test.id);
    this.scheduleLive();
  }

  async onEnd(result: FullResult): Promise<void> {
    this.ended = true;
    if (this.liveTimer) clearTimeout(this.liveTimer);

    const data = this.buildData(result);
    // `--list` or a run stopped before any test started: show the page, but don't record or notify
    const executed = this.rootSuite.allTests().some(t => t.results.length > 0);
    if (!executed) {
      data.history = this.prevHistory.map(summaryOf);
      this.writeHtml(data);
      return;
    }
    const c = data.run.counts;
    const history = this.updateHistory({
      startTime: data.run.startTime,
      duration: data.run.duration,
      status: data.run.status,
      passed: c.passed,
      failed: c.failed,
      flaky: c.flaky,
      skipped: c.skipped,
      tests: Object.fromEntries(
        data.tests.map(t => [
          t.id,
          [
            OUTCOME_CODE[t.outcome as FinalOutcome] ?? 's',
            Math.round(t.duration),
            (t.project ? `[${t.project}] ` : '') + `${t.file} › ${[...t.describePath, t.title].join(' › ')}`,
          ],
        ]),
      ),
    });
    data.history = history.map(summaryOf);
    this.writeHtml(data);

    const rel = path.relative(process.cwd(), this.outFile);
    console.log(`\n  Dashboard report: ${rel}`);

    if (this.options.zip) {
      this.safely('zip', () => {
        const root = path.resolve(process.cwd());
        if (this.outDir === root || this.outDir === path.resolve(this.config.rootDir)) {
          console.warn('  [dashboard] zip skipped: the report folder is the project folder');
          return;
        }
        zipDirectory(this.outDir, this.options.zipFile);
        console.log(`  Dashboard bundle: ${path.relative(process.cwd(), this.options.zipFile)}`);
      });
    }

    await this.notify(data);
    console.log('');
  }

  // ---------- live ----------

  private scheduleLive() {
    if (!this.options.live || this.ended || this.liveTimer) return;
    this.liveTimer = setTimeout(() => {
      this.liveTimer = undefined;
      if (!this.ended) this.safely('live update', () => this.writeHtml(this.buildData(null)));
    }, this.options.liveIntervalMs);
    this.liveTimer.unref?.();
  }

  private safely(what: string, fn: () => void) {
    try {
      fn();
    } catch (e) {
      console.warn(`  [dashboard] ${what} failed: ${(e as Error).message}`);
    }
  }

  // ---------- data ----------

  private buildData(result: FullResult | null): ReportData {
    const final = !!result;
    const prev = this.prevHistory.slice(-(this.options.historyLimit - 1));
    const tests = this.rootSuite.allTests().map(t => this.toTestData(t, final, prev));
    const counts: Counts = { passed: 0, failed: 0, flaky: 0, skipped: 0, running: 0, pending: 0 };
    for (const t of tests) counts[t.outcome]++;
    return {
      run: {
        title: this.options.title,
        status: result ? result.status : 'running',
        live: !final,
        startTime: this.startTime.toISOString(),
        duration: result ? result.duration : Date.now() - this.startTime.getTime(),
        counts,
        total: tests.length,
        env: this.env(),
      },
      tests,
      changes: this.compare(tests),
      history: prev.map(summaryOf),
      prevRuns: prev.map(h => h.startTime),
    };
  }

  env() {
    const e = process.env;
    return {
      playwright: this.config.version,
      node: process.version,
      os: `${os.type()} ${os.release()} (${os.arch()})`,
      host: os.hostname(),
      workers: this.config.workers,
      retries: this.config.projects[0]?.retries ?? 0,
      projects: this.config.projects.map(p => p.name).filter(Boolean),
      shard: this.config.shard ? `${this.config.shard.current}/${this.config.shard.total}` : null,
      ci: !!e.CI,
      branch: e.GITHUB_HEAD_REF || e.GITHUB_REF_NAME || e.BRANCH_NAME || null,
      commit: (e.GITHUB_SHA || e.GIT_COMMIT || '').slice(0, 7) || null,
      buildUrl:
        e.GITHUB_SERVER_URL && e.GITHUB_RUN_ID
          ? `${e.GITHUB_SERVER_URL}/${e.GITHUB_REPOSITORY}/actions/runs/${e.GITHUB_RUN_ID}`
          : e.BUILD_URL || null,
    };
  }

  private toTestData(test: TestCase, final: boolean, prev: HistoryEntry[]): TestData {
    const titlePath = test.titlePath(); // ['', project, file, ...describes, title]
    const file = slash(path.relative(this.config.rootDir, test.location.file));
    const outcomeMap: Record<ReturnType<TestCase['outcome']>, FinalOutcome> = {
      expected: 'passed',
      unexpected: 'failed',
      flaky: 'flaky',
      skipped: 'skipped',
    };
    const attempts = test.results
      .filter(r => final || this.finished.has(r))
      .map(r => this.toAttempt(r, final));
    let outcome: Outcome;
    if (!final && this.running.has(test.id)) outcome = 'running';
    else if (!final && attempts.length === 0) outcome = 'pending';
    else outcome = outcomeMap[test.outcome()];

    return {
      id: test.id,
      title: test.title,
      describePath: titlePath.slice(3, -1),
      file,
      line: test.location.line,
      project: test.parent.project()?.name ?? '',
      tags: test.tags,
      ...this.ownership(test, file),
      annotations: test.annotations.map(a => ({ type: a.type, description: a.description })),
      outcome,
      duration: attempts.reduce((s, a) => s + a.duration, 0),
      attempts,
      hist: prev.map(h => {
        const e = h.tests?.[test.id];
        return e ? [e[0], e[1]] : null;
      }),
    };
  }

  /** owner/area from annotations, then @owner:x / @area:x tags, then path patterns */
  private ownership(test: TestCase, testDirPath: string): { owner?: string; area?: string } {
    // patterns may be written relative to testDir ('login*') or to the project ('tests/login*')
    const configDir = this.config.configFile ? path.dirname(this.config.configFile) : process.cwd();
    const paths = [testDirPath, slash(path.relative(configDir, test.location.file))];
    const fromAnn = (types: string[]) => test.annotations.find(a => types.includes(a.type) && a.description)?.description;
    const fromTag = (keys: string[]) => {
      for (const t of test.tags) {
        const m = /^@(\w+)[:=](.+)$/.exec(t);
        if (m && keys.includes(m[1].toLowerCase())) return m[2];
      }
      return undefined;
    };
    const fromMap = (map: Record<string, string>) =>
      Object.entries(map).find(([pattern]) => {
        const re = globToRegExp(pattern);
        return paths.some(p => re.test(p));
      })?.[1];
    return {
      owner: fromAnn(['owner', 'team']) ?? fromTag(['owner', 'team']) ?? fromMap(this.options.owners),
      area: fromAnn(['area', 'feature', 'component']) ?? fromTag(['area', 'feature']) ?? fromMap(this.options.areas),
    };
  }

  private toAttempt(r: TestResult, final: boolean): AttemptData {
    return {
      retry: r.retry,
      status: r.status,
      duration: r.duration,
      startTime: r.startTime.toISOString(),
      workerIndex: r.workerIndex,
      errors: r.errors.map(e => ({
        message: stripAnsi(e.message ?? e.value ?? ''),
        stack: e.stack ? stripAnsi(e.stack) : undefined,
        snippet: e.snippet ? stripAnsi(e.snippet) : undefined,
        location: e.location ? `${path.basename(e.location.file)}:${e.location.line}` : undefined,
      })),
      steps: r.steps.map(s => this.toStep(s, 0)).filter((s): s is StepData => !!s),
      stdout: r.stdout.map(c => stripAnsi(c.toString())).join(''),
      stderr: r.stderr.map(c => stripAnsi(c.toString())).join(''),
      attachments: r.attachments.map(a => this.toAttachment(a, final)),
    };
  }

  private toStep(step: TestStep, depth: number): StepData | null {
    // keep what a reader cares about; hooks/fixtures add noise
    if (!['test.step', 'expect', 'pw:api'].includes(step.category)) return null;
    return {
      title: step.title,
      category: step.category,
      duration: step.duration,
      error: step.error ? stripAnsi(step.error.message ?? '').split('\n')[0] : undefined,
      steps:
        depth < 4
          ? step.steps.map(s => this.toStep(s, depth + 1)).filter((s): s is StepData => !!s)
          : [],
    };
  }

  private toAttachment(a: TestResult['attachments'][number], final: boolean): AttachmentData {
    const ct = a.contentType || 'application/octet-stream';
    const kind: AttachmentData['kind'] = ct.startsWith('image/')
      ? 'image'
      : ct.startsWith('video/')
        ? 'video'
        : a.name === 'trace' || (a.path ?? '').endsWith('.zip')
          ? 'trace'
          : ct.startsWith('text/') || ct.includes('json')
            ? 'text'
            : 'other';
    const out: AttachmentData = { name: a.name, contentType: ct, kind };

    if (a.body) {
      if (kind === 'image') out.src = `data:${ct};base64,${a.body.toString('base64')}`;
      else if (a.body.length < 100_000) out.text = a.body.toString('utf-8');
      return out;
    }
    if (a.path && fs.existsSync(a.path)) {
      const size = fs.statSync(a.path).size;
      if (kind === 'image' && this.options.embedImages && size <= this.options.maxEmbedSizeMB * 1024 * 1024) {
        out.src = `data:${ct};base64,${fs.readFileSync(a.path).toString('base64')}`;
      } else if (kind === 'text' && size < 100_000) {
        out.text = fs.readFileSync(a.path, 'utf-8');
      } else {
        const file = this.options.bundle && final ? this.bundleFile(a.path) : a.path;
        out.src = slash(path.relative(this.outDir, file));
        out.cliPath = slash(path.relative(process.cwd(), file));
      }
    }
    return out;
  }

  /** copy a linked attachment into the report folder so the folder stands alone */
  private bundleFile(src: string): string {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const hash = crypto.createHash('sha1').update(path.resolve(src)).digest('hex').slice(0, 10);
    const dest = path.join(this.dataDir, `${hash}-${path.basename(src)}`);
    if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
    return dest;
  }

  private compare(tests: TestData[]): Changes | null {
    const prev = [...this.prevHistory].reverse().find(h => h.tests);
    if (!prev?.tests) return null;
    const ids = new Set(tests.map(t => t.id));
    const ch: Changes = {
      prevStartTime: prev.startTime,
      prevCounts: { passed: prev.passed, failed: prev.failed, flaky: prev.flaky, skipped: prev.skipped },
      newlyFailing: [],
      fixed: [],
      newTests: [],
      removed: Object.entries(prev.tests)
        .filter(([id]) => !ids.has(id))
        .map(([, e]) => e[2]),
      slower: [],
    };
    for (const t of tests) {
      if (t.outcome === 'running' || t.outcome === 'pending') continue;
      const p = prev.tests[t.id];
      if (!p) {
        ch.newTests.push(t.id);
        continue;
      }
      if (t.outcome === 'failed' && (p[0] === 'p' || p[0] === 'k')) ch.newlyFailing.push(t.id);
      else if ((t.outcome === 'passed' || t.outcome === 'flaky') && p[0] === 'f') ch.fixed.push(t.id);
      if (t.outcome === 'passed' && p[0] === 'p' && t.duration > p[1] * 1.5 && t.duration - p[1] > 1000)
        ch.slower.push({ id: t.id, before: p[1], after: Math.round(t.duration) });
    }
    ch.slower.sort((a, b) => b.after - b.before - (a.after - a.before));
    return ch;
  }

  // ---------- files ----------

  private readHistory(): HistoryEntry[] {
    try {
      const h = JSON.parse(fs.readFileSync(path.join(this.outDir, 'history.json'), 'utf-8'));
      return Array.isArray(h) ? h : [];
    } catch {
      return []; // first run
    }
  }

  private updateHistory(entry: HistoryEntry): HistoryEntry[] {
    if (!this.options.history) return [entry];
    const history = [...this.prevHistory, entry].slice(-this.options.historyLimit);
    fs.mkdirSync(this.outDir, { recursive: true });
    fs.writeFileSync(path.join(this.outDir, 'history.json'), JSON.stringify(history));
    return history;
  }

  private writeHtml(data: ReportData) {
    fs.mkdirSync(this.outDir, { recursive: true });
    const html = renderHtml(data);
    // write then rename, so a page refreshing mid-write never sees half a file
    const tmp = this.outFile + '.tmp';
    fs.writeFileSync(tmp, html, 'utf-8');
    try {
      fs.renameSync(tmp, this.outFile);
    } catch {
      fs.writeFileSync(this.outFile, html, 'utf-8');
      fs.rmSync(tmp, { force: true });
    }
  }

  // ---------- notifications ----------

  private async notify(data: ReportData) {
    const n = this.options.notify;
    const e = process.env;
    const c = data.run.counts;
    const ok = data.run.status === 'passed' && c.failed === 0;
    const when = n.when ?? 'always';
    if (when === 'never' || (when === 'failure' && ok)) return;

    const slack = n.slackWebhookUrl ?? e.DASHBOARD_SLACK_WEBHOOK;
    const teams = n.teamsWebhookUrl ?? e.DASHBOARD_TEAMS_WEBHOOK;
    const hook = n.webhookUrl ?? e.DASHBOARD_WEBHOOK;
    const email = {
      ...n.email,
      to: n.email?.to ?? e.DASHBOARD_EMAIL_TO,
      from: n.email?.from ?? e.DASHBOARD_EMAIL_FROM,
      smtp: n.email?.smtp ?? e.DASHBOARD_SMTP_URL,
    };
    const s = this.summary(data, ok);

    const jobs: [string, Promise<unknown>][] = [];
    if (slack) jobs.push(['Slack', postJson(slack, slackPayload(s))]);
    if (teams) jobs.push(['Teams', postJson(teams, teamsPayload(s))]);
    if (hook) jobs.push(['webhook', postJson(hook, s)]);
    if (email.to && email.from && email.smtp) jobs.push(['email', this.sendEmail(s, email)]);

    const results = await Promise.allSettled(jobs.map(j => j[1]));
    results.forEach((r, i) =>
      console.log(
        r.status === 'fulfilled'
          ? `  Notified: ${jobs[i][0]}`
          : `  [dashboard] ${jobs[i][0]} notification failed: ${(r.reason as Error)?.message ?? r.reason}`,
      ),
    );
  }

  private summary(data: ReportData, ok: boolean): Summary {
    const { run, tests, changes } = data;
    const c = run.counts;
    const executed = run.total - c.skipped;
    return {
      title: run.title,
      ok,
      status: run.status,
      startTime: run.startTime,
      duration: fmtMs(run.duration),
      total: run.total,
      passed: c.passed,
      failed: c.failed,
      flaky: c.flaky,
      skipped: c.skipped,
      passRate: executed ? Math.round(((c.passed + c.flaky) / executed) * 1000) / 10 : 0,
      newlyFailing: changes?.newlyFailing.length ?? null,
      fixed: changes?.fixed.length ?? null,
      branch: run.env.branch,
      commit: run.env.commit,
      reportUrl: this.options.notify.reportUrl ?? process.env.DASHBOARD_REPORT_URL ?? run.env.buildUrl ?? null,
      failures: tests
        .filter(t => t.outcome === 'failed')
        .map(t => ({
          test: `${t.file}:${t.line} › ${[...t.describePath, t.title].join(' › ')}`,
          owner: t.owner ?? null,
          error: (t.attempts.at(-1)?.errors[0]?.message ?? '').split('\n')[0].slice(0, 200),
        })),
    };
  }

  private async sendEmail(s: Summary, email: NonNullable<NotifyOptions['email']>) {
    let nodemailer: any;
    try {
      nodemailer = createRequire(path.join(process.cwd(), 'package.json'))('nodemailer');
    } catch {
      throw new Error('nodemailer is not installed (npm i -D nodemailer)');
    }
    const transport = nodemailer.createTransport(email.smtp);
    await transport.sendMail({
      from: email.from,
      to: email.to,
      subject: email.subject ?? `${s.ok ? '✅' : '❌'} ${s.title}: ${s.failed} failed, ${s.passed} passed`,
      html: emailHtml(s),
      attachments:
        email.attachReport === false ? [] : [{ filename: 'test-dashboard.html', path: this.outFile }],
    });
  }
}

interface Summary {
  title: string;
  ok: boolean;
  status: string;
  startTime: string;
  duration: string;
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  passRate: number;
  newlyFailing: number | null;
  fixed: number | null;
  branch: string | null;
  commit: string | null;
  reportUrl: string | null;
  failures: { test: string; owner: string | null; error: string }[];
}

function summaryOf(h: HistoryEntry): RunSummary {
  const { startTime, duration, status, passed, failed, flaky, skipped } = h;
  return { startTime, duration, status, passed, failed, flaky, skipped };
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text().catch(() => '')}`.trim());
}

const headline = (s: Summary) => (s.ok ? '✅ ' : '❌ ') + s.title + ': ' + (s.ok ? 'passed' : 'FAILED');
const countsLine = (s: Summary) =>
  `${s.passed} passed · ${s.failed} failed · ${s.flaky} flaky · ${s.skipped} skipped — ${s.passRate}% pass rate in ${s.duration}`;
const changesLine = (s: Summary) =>
  s.newlyFailing === null ? '' : `Since last run: ${s.newlyFailing} newly failing, ${s.fixed} fixed`;
const gitLine = (s: Summary) => [s.branch && `branch ${s.branch}`, s.commit && `commit ${s.commit}`].filter(Boolean).join(' · ');

function slackPayload(s: Summary) {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const info = [countsLine(s), changesLine(s), gitLine(s)].filter(Boolean).map(esc).join('\n');
  const fails = s.failures.slice(0, 10).map(f => '• ' + esc(f.test) + (f.error ? '\n      _' + esc(f.error) + '_' : ''));
  if (s.failures.length > 10) fails.push(`…and ${s.failures.length - 10} more`);
  const blocks: unknown[] = [
    { type: 'header', text: { type: 'plain_text', text: headline(s).slice(0, 150) } },
    { type: 'section', text: { type: 'mrkdwn', text: info } },
  ];
  if (fails.length) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: ('*Failed tests*\n' + fails.join('\n')).slice(0, 2900) } });
  if (s.reportUrl)
    blocks.push({ type: 'actions', elements: [{ type: 'button', text: { type: 'plain_text', text: 'Open report' }, url: s.reportUrl }] });
  return { text: headline(s) + ' — ' + countsLine(s), blocks };
}

function teamsPayload(s: Summary) {
  const body: unknown[] = [
    { type: 'TextBlock', size: 'Large', weight: 'Bolder', wrap: true, color: s.ok ? 'Good' : 'Attention', text: headline(s) },
    {
      type: 'FactSet',
      facts: [
        { title: 'Passed', value: String(s.passed) },
        { title: 'Failed', value: String(s.failed) },
        { title: 'Flaky', value: String(s.flaky) },
        { title: 'Skipped', value: String(s.skipped) },
        { title: 'Pass rate', value: s.passRate + '%' },
        { title: 'Duration', value: s.duration },
        ...(s.newlyFailing !== null ? [{ title: 'Since last run', value: `${s.newlyFailing} newly failing, ${s.fixed} fixed` }] : []),
        ...(gitLine(s) ? [{ title: 'Source', value: gitLine(s) }] : []),
      ],
    },
  ];
  if (s.failures.length)
    body.push({
      type: 'TextBlock',
      wrap: true,
      text: '**Failed tests**\n\n' + s.failures.slice(0, 10).map(f => '- ' + f.test + (f.error ? ' — _' + f.error + '_' : '')).join('\n') +
        (s.failures.length > 10 ? `\n\n…and ${s.failures.length - 10} more` : ''),
    });
  return {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body,
          actions: s.reportUrl ? [{ type: 'Action.OpenUrl', title: 'Open report', url: s.reportUrl }] : [],
        },
      },
    ],
  };
}

function emailHtml(s: Summary): string {
  const e = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const color = s.ok ? '#12a150' : '#d92d20';
  const rows = s.failures
    .slice(0, 25)
    .map(f => `<tr><td style="padding:4px 8px;border-bottom:1px solid #eee">${e(f.test)}<br><span style="color:#888">${e(f.error)}</span></td></tr>`)
    .join('');
  return `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1d2330">
<h2 style="color:${color};margin:0 0 8px">${e(headline(s))}</h2>
<p>${e(countsLine(s))}<br>${e(changesLine(s))}<br>${e(gitLine(s))}</p>
${rows ? `<h3>Failed tests</h3><table style="border-collapse:collapse">${rows}</table>` : ''}
${s.reportUrl ? `<p><a href="${e(s.reportUrl)}">Open report</a></p>` : ''}
<p style="color:#888">The full dashboard is attached as an HTML file.</p></div>`;
}

// ---------- zip (no dependencies) ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  const native = (zlib as unknown as { crc32?: (b: Buffer) => number }).crc32;
  if (native) return native(buf) >>> 0;
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zipDirectory(dir: string, zipFile: string) {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile() && !full.endsWith('.tmp') && path.resolve(full) !== path.resolve(zipFile)) files.push(full);
    }
  };
  walk(dir);

  fs.mkdirSync(path.dirname(zipFile), { recursive: true });
  const fd = fs.openSync(zipFile, 'w');
  const central: Buffer[] = [];
  let offset = 0;
  try {
    for (const full of files) {
      const data = fs.readFileSync(full);
      const deflated = zlib.deflateRawSync(data);
      const store = deflated.length >= data.length;
      const body = store ? data : deflated;
      const name = Buffer.from(slash(path.relative(dir, full)), 'utf8');
      const crc = crc32(data);
      const m = fs.statSync(full).mtime;
      const time = (m.getHours() << 11) | (m.getMinutes() << 5) | (m.getSeconds() >> 1);
      const date = ((Math.max(m.getFullYear(), 1980) - 1980) << 9) | ((m.getMonth() + 1) << 5) | m.getDate();

      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(0x0800, 6); // UTF-8 names
      local.writeUInt16LE(store ? 0 : 8, 8);
      local.writeUInt16LE(time, 10);
      local.writeUInt16LE(date, 12);
      local.writeUInt32LE(crc, 14);
      local.writeUInt32LE(body.length, 18);
      local.writeUInt32LE(data.length, 22);
      local.writeUInt16LE(name.length, 26);
      fs.writeSync(fd, local);
      fs.writeSync(fd, name);
      fs.writeSync(fd, body);

      const cen = Buffer.alloc(46);
      cen.writeUInt32LE(0x02014b50, 0);
      cen.writeUInt16LE(20, 4);
      cen.writeUInt16LE(20, 6);
      cen.writeUInt16LE(0x0800, 8);
      cen.writeUInt16LE(store ? 0 : 8, 10);
      cen.writeUInt16LE(time, 12);
      cen.writeUInt16LE(date, 14);
      cen.writeUInt32LE(crc, 16);
      cen.writeUInt32LE(body.length, 20);
      cen.writeUInt32LE(data.length, 24);
      cen.writeUInt16LE(name.length, 28);
      cen.writeUInt32LE(offset, 42);
      central.push(cen, name);
      offset += local.length + name.length + body.length;
    }
    const cd = Buffer.concat(central);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(files.length, 8);
    end.writeUInt16LE(files.length, 10);
    end.writeUInt32LE(cd.length, 12);
    end.writeUInt32LE(offset, 16);
    fs.writeSync(fd, cd);
    fs.writeSync(fd, end);
  } finally {
    fs.closeSync(fd);
  }
}

// ---------- HTML ----------

function renderHtml(data: ReportData): string {
  // JSON inside <script>: escape "<" so test output can't close the tag
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${data.run.live ? '⏳ ' : ''}Test Dashboard</title>
<style>${CSS}</style>
</head>
<body>
<div id="app"></div>
<div id="lightbox" hidden><img alt=""></div>
<script id="report-data" type="application/json">${json}</script>
<script>${CLIENT_JS}</script>
</body>
</html>`;
}

const CSS = /* css */ `
:root{
  --bg:#f6f7f9;--panel:#fff;--text:#1d2330;--muted:#667085;--border:#e4e7ec;
  --pass:#12a150;--fail:#d92d20;--flaky:#dc8a00;--skip:#8a94a6;--pending:#c9cfd8;--accent:#3b6ef5;
  --code:#f2f4f7;--shadow:0 1px 2px rgba(16,24,40,.06);
}
[data-theme=dark]{
  --bg:#0f1217;--panel:#171b22;--text:#e6e9ef;--muted:#98a2b3;--border:#2a303b;
  --pass:#3ccb7f;--fail:#f97066;--flaky:#fdb022;--skip:#98a2b3;--pending:#3d4452;--accent:#7a9cff;
  --code:#1f242d;--shadow:none;
}
*{box-sizing:border-box}
body{margin:0;font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--text)}
.wrap{max-width:1280px;margin:0 auto;padding:24px}
header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:20px}
h1{font-size:22px;margin:0}
h2{font-size:15px;margin:0 0 12px}
h3{font-size:13px;margin:12px 0 4px}
.sub{color:var(--muted);font-size:13px}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;color:#fff;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap}
.b-passed{background:var(--pass)}.b-failed,.b-timedout,.b-interrupted{background:var(--fail)}.b-flaky{background:var(--flaky)}.b-skipped{background:var(--skip)}
.b-running{background:var(--accent)}.b-pending{background:var(--pending);color:var(--text)}
.btn{background:var(--panel);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:6px 12px;cursor:pointer;font:inherit}
.btn:hover{border-color:var(--accent)}
.grid{display:grid;gap:16px}
.kpis{grid-template-columns:repeat(auto-fit,minmax(140px,1fr));margin-bottom:16px}
.card{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:16px;box-shadow:var(--shadow);min-width:0}
.kpi{cursor:pointer;border-top:4px solid var(--border)}
.kpi .v{font-size:28px;font-weight:700}
.kpi .l{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.kpi.k-passed{border-top-color:var(--pass)}.kpi.k-failed{border-top-color:var(--fail)}
.kpi.k-flaky{border-top-color:var(--flaky)}.kpi.k-skipped{border-top-color:var(--skip)}.kpi.k-pending{border-top-color:var(--pending)}
.kpi.k-total,.kpi.k-rate,.kpi.k-time{border-top-color:var(--accent)}
.delta{font-size:12px;color:var(--muted)}.delta.bad{color:var(--fail)}.delta.good{color:var(--pass)}
.row2{grid-template-columns:300px 1fr;margin-bottom:16px}
.row3{grid-template-columns:1fr 1fr;margin-bottom:16px}
@media (max-width:900px){.row2,.row3{grid-template-columns:1fr}}
.donut{display:flex;gap:16px;align-items:center}
.legend div{display:flex;align-items:center;gap:8px;font-size:13px}
.dot{width:10px;height:10px;border-radius:3px;display:inline-block}
.dots{white-space:nowrap;display:inline-flex;gap:2px;align-items:center}
.dots i{display:inline-block;width:8px;height:12px;border-radius:2px}
.dots i.none{border:1px dashed var(--border)}
.trend{display:flex;align-items:flex-end;gap:6px;height:150px;padding-top:8px}
.trend .bar{flex:1;display:flex;flex-direction:column-reverse;min-width:8px;max-width:40px;border-radius:4px;overflow:hidden;cursor:default}
.trend .bar.current{outline:2px solid var(--accent);outline-offset:2px}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--border);vertical-align:top}
th{color:var(--muted);font-weight:600;font-size:12px}
.mini{display:flex;height:8px;border-radius:4px;overflow:hidden;background:var(--code);min-width:80px}
.chg ul{margin:4px 0 10px;padding-left:18px}
.chg b{font-size:13px}.c-bad{color:var(--fail)}.c-good{color:var(--pass)}.c-warn{color:var(--flaky)}
.live{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-bottom:16px;border-color:var(--accent)}
.pulse{width:10px;height:10px;border-radius:50%;background:var(--accent);animation:p 1.2s infinite}
@keyframes p{50%{opacity:.25}}
.prog{flex:1;min-width:200px;height:8px;background:var(--code);border-radius:4px;overflow:hidden}
.prog div{height:100%;background:var(--accent);transition:width .3s}
.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
.chip{border:1px solid var(--border);background:var(--panel);color:var(--text);border-radius:999px;padding:4px 12px;cursor:pointer;font:inherit;font-size:13px}
.chip.on{background:var(--accent);border-color:var(--accent);color:#fff}
input[type=search],select{font:inherit;padding:6px 10px;border:1px solid var(--border);border-radius:8px;background:var(--panel);color:var(--text)}
input[type=search]{flex:1;min-width:200px}
.group{margin-bottom:12px}
.group>summary{cursor:pointer;font-weight:600;padding:8px 4px;list-style:none;display:flex;gap:8px;align-items:center}
.group>summary::before{content:"▸";color:var(--muted)}
.group[open]>summary::before{content:"▾"}
.test{border:1px solid var(--border);border-left:4px solid var(--skip);border-radius:8px;margin:6px 0;background:var(--panel)}
.test.o-passed{border-left-color:var(--pass)}.test.o-failed{border-left-color:var(--fail)}.test.o-flaky{border-left-color:var(--flaky)}
.test.o-running{border-left-color:var(--accent)}.test.o-pending{border-left-color:var(--pending)}
.test>summary{cursor:pointer;padding:10px 12px;display:flex;gap:10px;align-items:center;list-style:none}
.test>summary .t{flex:1;min-width:0}
.test>summary .path{color:var(--muted);font-size:12px}
.tag{font-size:11px;padding:1px 8px;border-radius:999px;background:var(--code);color:var(--muted);margin-left:4px}
.dur{color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.body{padding:0 12px 12px}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--border);margin-bottom:10px;flex-wrap:wrap}
.tabs button{background:none;border:none;color:var(--muted);padding:6px 10px;cursor:pointer;font:inherit;border-bottom:2px solid transparent}
.tabs button.on{color:var(--text);border-bottom-color:var(--accent)}
pre{background:var(--code);padding:10px;border-radius:8px;overflow:auto;font:12px/1.45 ui-monospace,Consolas,monospace;max-height:420px;margin:6px 0;white-space:pre-wrap;word-break:break-word}
pre.err{border-left:3px solid var(--fail)}
.steps{font-size:13px}
.steps .s{display:flex;gap:8px;padding:2px 0}
.steps .s .n{flex:1}
.steps .s.bad .n{color:var(--fail)}
.steps .kids{margin-left:18px;border-left:1px dashed var(--border);padding-left:8px}
.shots{display:flex;flex-wrap:wrap;gap:10px}
.shots img{max-width:320px;max-height:220px;border:1px solid var(--border);border-radius:6px;cursor:zoom-in}
.copy{font-size:12px;padding:2px 8px;margin-left:6px}
#lightbox{position:fixed;inset:0;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;z-index:9;cursor:zoom-out}
#lightbox[hidden]{display:none}
#lightbox img{max-width:95vw;max-height:95vh}
.empty{color:var(--muted);padding:20px;text-align:center}
.env{grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px 16px;font-size:13px}
.env b{display:block;color:var(--muted);font-weight:500;font-size:12px}
code{font:12px ui-monospace,Consolas,monospace}
a{color:var(--accent)}
`;

const CLIENT_JS = /* js */ `
(function(){
const D = JSON.parse(document.getElementById('report-data').textContent);
const T = D.tests, R = D.run, CH = D.changes, PREV = D.prevRuns || [];
const byId = new Map(T.map(t => [t.id, t]));
const COLORS = {passed:'var(--pass)',failed:'var(--fail)',flaky:'var(--flaky)',skipped:'var(--skip)',running:'var(--accent)',pending:'var(--pending)'};
const ORDER = (R.live ? ['running','pending'] : []).concat(['failed','flaky','passed','skipped']);
const FINAL = ['passed','failed','flaky','skipped'];
const CODE = {p:'passed',f:'failed',k:'flaky',s:'skipped'};
const state = { status:new Set(), q:'', group:'file', sort:'status' };

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = ms => { if (ms < 1000) return Math.round(ms)+'ms'; const s = ms/1000; if (s < 60) return s.toFixed(1)+'s'; const m = Math.floor(s/60); return m+'m '+Math.round(s%60)+'s'; };
const pct = (a,b) => b ? Math.round(a*1000/b)/10 : 0;
const fullTitle = t => [...t.describePath, t.title].join(' › ');
const link = t => '<a href="#" data-test="'+t.id+'">'+esc(t.title)+'</a>';
const miniBar = g => '<div class="mini">'+['passed','flaky','failed','skipped','running','pending'].map(k => g[k] ? '<div title="'+k+': '+g[k]+'" style="flex:'+g[k]+';background:'+COLORS[k]+'"></div>' : '').join('')+'</div>';
const newCounts = () => ({n:0,dur:0,passed:0,failed:0,flaky:0,skipped:0,running:0,pending:0});

// ---------- per-test history ----------
function runsOf(t){
  const arr = t.hist.map((h,i) => h ? {o:CODE[h[0]], d:h[1], at:PREV[i]} : null);
  if (FINAL.includes(t.outcome)) arr.push({o:t.outcome, d:t.duration, at:R.startTime, current:true});
  return arr;
}
function stability(t){
  const r = runsOf(t).filter(x => x && x.o !== 'skipped');
  const bad = r.filter(x => x.o !== 'passed').length;
  let flips = 0; for (let i = 1; i < r.length; i++) if ((r[i].o==='passed') !== (r[i-1].o==='passed')) flips++;
  return {n:r.length, bad, flips, rate: r.length ? bad/r.length : 0};
}
function dots(t, n){
  return '<span class="dots">'+runsOf(t).slice(-(n||10)).map(x => x
    ? '<i title="'+esc(new Date(x.at).toLocaleString()+' · '+x.o+' · '+fmt(x.d)+(x.current?' (this run)':''))+'" style="background:'+COLORS[x.o]+'"></i>'
    : '<i class="none" title="not in that run"></i>').join('')+'</span>';
}

// ---------- theme ----------
const savedTheme = localStorage.getItem('pw-dash-theme');
document.documentElement.dataset.theme = savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

// ---------- url hash <-> filter state (shareable links) ----------
function readHash(){
  const p = new URLSearchParams(location.hash.slice(1));
  state.status = new Set((p.get('s')||'').split(',').filter(Boolean));
  state.q = p.get('q') || '';
  state.group = p.get('g') || 'file';
  state.sort = p.get('o') || 'status';
}
function writeHash(){
  const p = new URLSearchParams();
  if (state.status.size) p.set('s',[...state.status].join(','));
  if (state.q) p.set('q',state.q);
  if (state.group !== 'file') p.set('g',state.group);
  if (state.sort !== 'status') p.set('o',state.sort);
  history.replaceState(null,'','#'+p.toString());
}
readHash();

// ---------- sections ----------
function liveBanner(){
  if (!R.live) return '';
  const c = R.counts, done = R.total - c.pending - c.running;
  return '<div class="card live"><span class="pulse"></span><b>Running…</b><span>'+done+' of '+R.total+' done · '+c.running+' in progress · '+fmt(R.duration)+'</span>'+
    '<div class="prog"><div style="width:'+pct(done,R.total)+'%"></div></div><span class="sub">This page refreshes itself until the run ends.</span></div>';
}

function delta(k){
  if (!CH || R.live) return '';
  const d = R.counts[k] - CH.prevCounts[k];
  if (!d) return '<div class="delta">same as last run</div>';
  const worse = (k==='failed'||k==='flaky') ? d > 0 : k==='passed' ? d < 0 : null;
  return '<div class="delta '+(worse===null?'':worse?'bad':'good')+'">'+(d>0?'+':'')+d+' vs last run</div>';
}

function donut(){
  const c = R.counts, total = R.total || 1;
  let acc = 0; const r = 52, C = 2*Math.PI*r;
  const arcs = ORDER.map(k => { const len = c[k]/total*C; const a = '<circle r="'+r+'" cx="70" cy="70" fill="none" stroke="'+COLORS[k]+'" stroke-width="18" stroke-dasharray="'+len+' '+(C-len)+'" stroke-dashoffset="'+(-acc)+'" transform="rotate(-90 70 70)"/>'; acc += len; return a; }).join('');
  const rate = pct(c.passed + c.flaky, R.total - c.skipped - c.pending - c.running);
  return '<div class="donut"><svg width="140" height="140" viewBox="0 0 140 140"><circle r="'+r+'" cx="70" cy="70" fill="none" stroke="var(--code)" stroke-width="18"/>'+arcs+
    '<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="700" fill="var(--text)">'+rate+'%</text><text x="70" y="88" text-anchor="middle" font-size="11" fill="var(--muted)">pass rate</text></svg>'+
    '<div class="legend">'+ORDER.map(k => '<div><span class="dot" style="background:'+COLORS[k]+'"></span>'+k+' <b>'+c[k]+'</b> <span class="sub">('+pct(c[k],R.total)+'%)</span></div>').join('')+'</div></div>';
}

function trend(){
  const H = D.history || [];
  if (H.length < 2) return '<div class="empty">The trend appears after the second run.</div>';
  const max = Math.max(...H.map(r => r.passed+r.failed+r.flaky+r.skipped), 1);
  const bars = H.map((r,i) => {
    const tot = r.passed+r.failed+r.flaky+r.skipped;
    const tip = new Date(r.startTime).toLocaleString()+'\\n'+FINAL.map(k=>k+': '+r[k]).join('  ')+'\\nduration: '+fmt(r.duration);
    return '<div class="bar'+(i===H.length-1 && !R.live?' current':'')+'" title="'+esc(tip)+'" style="height:'+(tot/max*100)+'%">'+
      ['passed','flaky','skipped','failed'].map(k => r[k] ? '<div style="flex:'+r[k]+';background:'+COLORS[k]+'"></div>' : '').join('')+'</div>';
  }).join('');
  const durs = H.map(r=>r.duration), dmax = Math.max(...durs,1);
  const pts = durs.map((d,i)=> (i/(durs.length-1)*100)+','+(30-d/dmax*28)).join(' ');
  return '<div class="trend">'+bars+'</div><div class="sub" style="margin-top:10px">Run duration (longest '+fmt(dmax)+')</div><svg viewBox="0 0 100 30" preserveAspectRatio="none" style="width:100%;height:40px"><polyline points="'+pts+'" fill="none" stroke="var(--accent)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>';
}

function changesCard(){
  if (!CH) return '<div class="empty">The comparison appears after the next run.</div>';
  const li = id => { const t = byId.get(id); return t ? '<li>'+link(t)+' <span class="sub">'+esc(t.file)+'</span></li>' : ''; };
  const sec = (label, cls, items) => items.length ? '<div class="chg"><b class="'+cls+'">'+label+' ('+items.length+')</b><ul>'+items.slice(0,8).join('')+(items.length>8?'<li class="sub">…and '+(items.length-8)+' more</li>':'')+'</ul></div>' : '';
  const html =
    sec('Newly failing','c-bad',CH.newlyFailing.map(li)) +
    sec('Fixed','c-good',CH.fixed.map(li)) +
    sec('Slower (over 1.5× and +1s)','c-warn',CH.slower.map(s => { const t = byId.get(s.id); return t ? '<li>'+link(t)+' <span class="sub">'+fmt(s.before)+' → '+fmt(s.after)+'</span></li>' : ''; })) +
    sec('New tests','',CH.newTests.map(li)) +
    sec('Removed tests','',CH.removed.map(x => '<li>'+esc(x)+'</li>'));
  return '<div class="sub" style="margin-bottom:8px">Compared with the run of '+new Date(CH.prevStartTime).toLocaleString()+(R.live?' (so far)':'')+'</div>'+(html || '<div class="empty">No changes: same results as last run.</div>');
}

function unstableCard(){
  if (!PREV.length) return '<div class="empty">Builds up from the second run on.</div>';
  const list = T.map(t => ({t, s:stability(t)})).filter(x => x.s.n >= 2 && x.s.bad > 0)
    .sort((a,b) => b.s.rate-a.s.rate || b.s.flips-a.s.flips).slice(0,8);
  if (!list.length) return '<div class="empty">No test failed in the last '+(PREV.length+1)+' runs 🎉</div>';
  return '<table><tr><th>Test</th><th>Last runs (newest right)</th><th>Not passing</th></tr>'+list.map(x =>
    '<tr><td>'+link(x.t)+'<div class="sub">'+esc(x.t.file)+'</div></td><td>'+dots(x.t,15)+'</td><td><b>'+Math.round(x.s.rate*100)+'%</b> <span class="sub">'+x.s.bad+' of '+x.s.n+'</span></td></tr>').join('')+'</table>';
}

function failureReasons(){
  const m = {};
  T.filter(t=>t.outcome==='failed'||t.outcome==='flaky').forEach(t => {
    const a = t.attempts.find(a=>a.errors.length); if (!a) return;
    const key = a.errors[0].message.split('\\n')[0].replace(/\\d+ms/g,'Nms').replace(/"[^"]{40,}"/g,'"…"').slice(0,160);
    (m[key] ||= []).push(t);
  });
  const rows = Object.entries(m).sort((a,b)=>b[1].length-a[1].length);
  if (!rows.length) return '<div class="empty">No failures 🎉</div>';
  return '<table><tr><th>Error</th><th>Tests</th></tr>'+rows.map(([k,ts]) => '<tr><td><code>'+esc(k)+'</code><div class="sub">'+ts.slice(0,3).map(link).join(', ')+(ts.length>3?' …':'')+'</div></td><td><b>'+ts.length+'</b></td></tr>').join('')+'</table>';
}

function slowest(){
  const top = [...T].filter(t=>FINAL.includes(t.outcome) && t.outcome!=='skipped').sort((a,b)=>b.duration-a.duration).slice(0,8);
  if (!top.length) return '<div class="empty">No tests finished yet.</div>';
  const max = top[0].duration || 1;
  return '<table>'+top.map(t => '<tr><td>'+link(t)+'<div class="sub">'+esc(t.file)+'</div></td><td style="width:35%"><div class="mini"><div style="width:'+(t.duration/max*100)+'%;background:var(--accent)"></div></div></td><td class="dur">'+fmt(t.duration)+'</td></tr>').join('')+'</table>';
}

function groupTable(keyFn, label, group){
  const m = {};
  T.forEach(t => { const k = keyFn(t); if (!k) return; const g = m[k] ||= newCounts(); g.n++; g.dur += t.duration; g[t.outcome]++; });
  const rows = Object.entries(m).sort((a,b)=> b[1].failed-a[1].failed || b[1].flaky-a[1].flaky || a[0].localeCompare(b[0]));
  if (!rows.length) return '';
  return '<table><tr><th>'+label+'</th><th>Tests</th><th>Result</th><th>Failed</th><th>Time</th></tr>'+rows.map(([k,g]) =>
    '<tr><td><a href="#" data-group="'+group+'" data-key="'+esc(k)+'">'+esc(k)+'</a></td><td>'+g.n+'</td><td>'+miniBar(g)+'</td><td>'+(g.failed?'<b class="c-bad">'+g.failed+'</b>':'0')+'</td><td class="dur">'+fmt(g.dur)+'</td></tr>').join('')+'</table>';
}

function ownershipCard(){
  const o = groupTable(t=>t.owner, 'Owner', 'owner'), a = groupTable(t=>t.area, 'Area', 'area');
  if (!o && !a) return '<div class="sub">No owners or areas yet. Add them to tests in any of these ways:</div>'+
    '<pre>'+esc("test('login', { annotation: { type: 'owner', description: 'team-auth' } }, ...)\\ntest('login', { tag: ['@owner:team-auth', '@area:login'] }, ...)\\n// or in the reporter options:\\nowners: { 'tests/login*': 'team-auth' }, areas: { 'tests/**/cart*': 'checkout' }")+'</pre>';
  return (o ? '<h3>By owner</h3>'+o : '') + (a ? '<h3>By area</h3>'+a : '');
}

function envCard(){
  const e = R.env;
  const items = [['Started',new Date(R.startTime).toLocaleString()],['Duration',fmt(R.duration)],['Playwright',e.playwright],['Node',e.node],['OS',e.os],['Host',e.host],['Workers',e.workers],['Retries',e.retries],['Projects',e.projects.join(', ')||'-']];
  if (e.shard) items.push(['Shard',e.shard]);
  if (e.branch) items.push(['Branch',e.branch]);
  if (e.commit) items.push(['Commit',e.commit]);
  return '<div class="grid env">'+items.map(([k,v])=>'<div><b>'+k+'</b>'+esc(v)+'</div>').join('')+(e.buildUrl?'<div><b>CI build</b><a href="'+esc(e.buildUrl)+'" target="_blank">open</a></div>':'')+'</div>';
}

// ---------- test list ----------
function stepsHtml(steps){
  return steps.map(s => '<div><div class="s'+(s.error?' bad':'')+'"><span class="n">'+(s.error?'✗ ':'')+esc(s.title)+(s.error?' <span class="sub">— '+esc(s.error)+'</span>':'')+'</span><span class="dur">'+fmt(s.duration)+'</span></div>'+
    (s.steps.length?'<div class="kids">'+stepsHtml(s.steps)+'</div>':'')+'</div>').join('');
}

function historyHtml(t){
  const runs = runsOf(t).filter(Boolean).reverse();
  if (runs.length < 2) return '';
  const s = stability(t);
  return '<div class="sub" style="margin-bottom:6px">Not passing in '+s.bad+' of '+s.n+' runs · result changed '+s.flips+' times</div>'+
    '<table><tr><th>Run</th><th>Result</th><th>Duration</th></tr>'+runs.map(x => '<tr><td>'+new Date(x.at).toLocaleString()+(x.current?' <span class="tag">this run</span>':'')+'</td><td><span class="badge b-'+x.o+'">'+x.o+'</span></td><td class="dur">'+fmt(x.d)+'</td></tr>').join('')+'</table>';
}

function attemptHtml(t, a){
  const tabs = [];
  if (a.errors.length) tabs.push(['Errors', a.errors.map(e => '<pre class="err">'+esc(e.message)+'</pre>'+(e.snippet?'<pre>'+esc(e.snippet)+'</pre>':'')+(e.stack?'<details><summary class="sub">Stack trace</summary><pre>'+esc(e.stack)+'</pre></details>':'')).join('')]);
  tabs.push(['Steps', a.steps.length ? '<div class="steps">'+stepsHtml(a.steps)+'</div>' : '<div class="empty">No steps recorded.</div>']);
  const imgs = a.attachments.filter(x=>x.kind==='image' && x.src && x.src.startsWith('data:'));
  const others = a.attachments.filter(x=>!imgs.includes(x));
  if (a.attachments.length) tabs.push(['Attachments ('+a.attachments.length+')',
    (imgs.length?'<div class="shots">'+imgs.map(i=>'<figure style="margin:0"><img src="'+esc(i.src)+'" alt="'+esc(i.name)+'"><figcaption class="sub">'+esc(i.name)+'</figcaption></figure>').join('')+'</div>':'')+
    others.map(x => {
      if (x.kind==='image' && x.src) return '<div><b>'+esc(x.name)+'</b><br><img src="'+esc(x.src)+'" style="max-width:480px" alt=""></div>';
      if (x.kind==='video' && x.src) return '<div><b>'+esc(x.name)+'</b><br><video controls src="'+esc(x.src)+'" style="max-width:480px"></video></div>';
      if (x.kind==='trace' && x.src) { const cmd = 'npx playwright show-trace "'+(x.cliPath||x.src)+'"'; return '<div style="margin:8px 0"><b>Trace</b>: <a href="'+esc(x.src)+'">'+esc(x.src)+'</a><pre>'+esc(cmd)+'</pre><button class="btn copy" data-copy="'+esc(cmd)+'">Copy command</button> or drop the file on <a href="https://trace.playwright.dev" target="_blank">trace.playwright.dev</a></div>'; }
      if (x.text != null) return '<div><b>'+esc(x.name)+'</b><pre>'+esc(x.text)+'</pre></div>';
      return '<div><b>'+esc(x.name)+'</b> '+(x.src?'<a href="'+esc(x.src)+'">'+esc(x.src)+'</a>':'<span class="sub">(not available)</span>')+'</div>';
    }).join('')]);
  if (a.stdout || a.stderr) tabs.push(['Console', (a.stdout?'<b>stdout</b><pre>'+esc(a.stdout)+'</pre>':'')+(a.stderr?'<b>stderr</b><pre class="err">'+esc(a.stderr)+'</pre>':'')]);
  const hist = historyHtml(t); if (hist) tabs.push(['History', hist]);
  if (t.annotations.length) tabs.push(['Annotations', t.annotations.map(n=>'<div><b>'+esc(n.type)+'</b> '+esc(n.description||'')+'</div>').join('')]);
  const id = 'a'+Math.random().toString(36).slice(2);
  return '<div class="tabs" data-tabs="'+id+'">'+tabs.map((x,i)=>'<button class="'+(i?'':'on')+'" data-i="'+i+'">'+x[0]+'</button>').join('')+'</div>'+
    tabs.map((x,i)=>'<div data-pane="'+id+'" data-i="'+i+'"'+(i?' hidden':'')+'>'+x[1]+'</div>').join('');
}

function testHtml(t){
  const tags = t.tags.map(g=>'<span class="tag">'+esc(g)+'</span>').join('') +
    (t.attempts.length > 1 ? '<span class="tag">'+t.attempts.length+' attempts</span>' : '') +
    (t.project ? '<span class="tag">'+esc(t.project)+'</span>' : '') +
    (t.owner ? '<span class="tag">owner: '+esc(t.owner)+'</span>' : '') +
    (t.area ? '<span class="tag">area: '+esc(t.area)+'</span>' : '');
  return '<details class="test o-'+t.outcome+'" id="t-'+t.id+'"><summary><span class="badge b-'+t.outcome+'">'+t.outcome+'</span>'+
    '<div class="t"><div>'+esc(t.title)+tags+'</div>'+
    '<div class="path">'+esc(t.file)+':'+t.line+(t.describePath.length?' › '+esc(t.describePath.join(' › ')):'')+'</div></div>'+
    (PREV.length ? dots(t,10) : '')+
    '<span class="dur">'+fmt(t.duration)+'</span></summary><div class="body" data-lazy="'+t.id+'"></div></details>';
}

function renderBody(el, t){
  if (!t.attempts.length) { el.innerHTML = '<div class="empty">'+(t.outcome==='running'?'Running now…':t.outcome==='pending'?'Not started yet.':'Not run.')+'</div>'+(historyHtml(t)); return; }
  if (t.attempts.length === 1) { el.innerHTML = attemptHtml(t, t.attempts[0]); return; }
  el.innerHTML = '<div class="toolbar">'+t.attempts.map((a,i)=>'<button class="chip" data-attempt="'+i+'">'+(i? 'Retry #'+i : 'Run')+' · '+a.status+' · '+fmt(a.duration)+'</button>').join('')+'</div><div class="att"></div>';
  const show = i => { el.querySelector('.att').innerHTML = attemptHtml(t, t.attempts[i]); el.querySelectorAll('[data-attempt]').forEach(b=>b.classList.toggle('on', +b.dataset.attempt===i)); };
  el.querySelectorAll('[data-attempt]').forEach(b => b.onclick = () => show(+b.dataset.attempt));
  show(t.attempts.length-1);
}

function filtered(){
  const q = state.q.toLowerCase();
  const list = T.filter(t => (!state.status.size || state.status.has(t.outcome)) &&
    (!q || (fullTitle(t)+' '+t.file+' '+t.tags.join(' ')+' '+t.project+' '+(t.owner||'')+' '+(t.area||'')).toLowerCase().includes(q) ||
      t.attempts.some(a=>a.errors.some(e=>e.message.toLowerCase().includes(q)))));
  const unstable = t => stability(t).rate;
  const cmp = {
    status:(a,b)=>ORDER.indexOf(a.outcome)-ORDER.indexOf(b.outcome),
    duration:(a,b)=>b.duration-a.duration,
    name:(a,b)=>a.title.localeCompare(b.title),
    file:(a,b)=>a.file.localeCompare(b.file)||a.line-b.line,
    unstable:(a,b)=>unstable(b)-unstable(a),
  }[state.sort] || (()=>0);
  return list.sort(cmp);
}

function renderList(){
  const list = filtered();
  const box = document.getElementById('list');
  document.getElementById('count').textContent = list.length+' of '+T.length+' tests';
  if (!list.length) { box.innerHTML = '<div class="empty">No tests match.</div>'; return; }
  if (state.group === 'none') { box.innerHTML = list.map(testHtml).join(''); return; }
  const keyOf = { file:t=>t.file, project:t=>t.project||'(default)', tag:t=>t.tags[0]||'(no tag)', describe:t=>t.describePath[0]||'(top level)', owner:t=>t.owner||'(no owner)', area:t=>t.area||'(no area)' }[state.group] || (t=>t.file);
  const groups = {}; list.forEach(t => (groups[keyOf(t)] ||= []).push(t));
  box.innerHTML = Object.entries(groups).map(([k,ts]) => {
    const c = {}; ts.forEach(t=>c[t.outcome]=(c[t.outcome]||0)+1);
    return '<details class="group" open><summary>'+esc(k)+' '+ORDER.filter(o=>c[o]).map(o=>'<span class="badge b-'+o+'">'+c[o]+'</span>').join(' ')+'</summary>'+ts.map(testHtml).join('')+'</details>';
  }).join('');
}

function syncControls(){
  document.querySelectorAll('[data-status]').forEach(c => c.classList.toggle('on', state.status.has(c.dataset.status)));
  document.getElementById('q').value = state.q;
  document.getElementById('group').value = state.group;
  document.getElementById('sort').value = state.sort;
}
function update(){ writeHash(); syncControls(); renderList(); }
const toList = () => document.getElementById('tests').scrollIntoView({behavior:'smooth'});

function openTest(id){
  state.status.clear(); state.q=''; update();
  const el = document.getElementById('t-'+id); if (!el) return;
  el.closest('.group')?.setAttribute('open','');
  el.open = true; el.scrollIntoView({behavior:'smooth',block:'start'});
}

// ---------- page ----------
const k = R.counts;
const rate = pct(k.passed + k.flaky, R.total - k.skipped - k.pending - k.running);
const kpis = [['total',R.total,'Total',''],['passed',k.passed,'Passed','passed'],['failed',k.failed,'Failed','failed'],['flaky',k.flaky,'Flaky','flaky'],['skipped',k.skipped,'Skipped','skipped']];
if (R.live) kpis.push(['pending',k.pending+k.running,'Remaining','pending']);
kpis.push(['rate',rate+'%','Pass rate',''],['time',fmt(R.duration),'Duration','']);

document.getElementById('app').innerHTML =
'<div class="wrap">'+
'<header><div><h1>'+esc(R.title)+'</h1><div class="sub">'+new Date(R.startTime).toLocaleString()+' · '+fmt(R.duration)+' · '+R.total+' tests'+(R.env.branch?' · '+esc(R.env.branch):'')+'</div></div>'+
'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="badge b-'+esc(R.status.toLowerCase())+'" style="font-size:14px;padding:4px 14px">Run '+esc(R.status)+'</span>'+
'<button class="btn" id="copyFailed" title="Copy a command that re-runs only the failed tests">Copy re-run failed</button>'+
'<button class="btn" id="csv">Export CSV</button><button class="btn" id="theme">◐ Theme</button></div></header>'+
liveBanner()+
'<div class="grid kpis">'+kpis.map(([c,v,l,s])=>'<div class="card kpi k-'+c+'" data-kpi="'+s+'"><div class="v">'+v+'</div><div class="l">'+l+'</div>'+(FINAL.includes(c)?delta(c):'')+'</div>').join('')+'</div>'+
'<div class="grid row2"><div class="card"><h2>Results</h2>'+donut()+'</div><div class="card"><h2>Trend (last '+(D.history||[]).length+' runs)</h2>'+trend()+'</div></div>'+
'<div class="grid row3"><div class="card"><h2>Changes since last run</h2>'+changesCard()+'</div><div class="card"><h2>Most unstable tests</h2>'+unstableCard()+'</div></div>'+
'<div class="grid row3"><div class="card"><h2>Top failure reasons</h2>'+failureReasons()+'</div><div class="card"><h2>Slowest tests</h2>'+slowest()+'</div></div>'+
'<div class="grid row3"><div class="card"><h2>By spec file</h2>'+groupTable(t=>t.file,'Spec file','file')+'</div><div class="card"><h2>Ownership</h2>'+ownershipCard()+'</div></div>'+
'<div class="card" id="tests" style="margin-bottom:16px"><h2>Tests <span class="sub" id="count"></span></h2>'+
'<div class="toolbar">'+ORDER.map(s=>'<button class="chip" data-status="'+s+'">'+s+' ('+k[s]+')</button>').join('')+
'<input type="search" id="q" placeholder="Search title, file, tag, owner, error…  (press / )">'+
'<label class="sub">Group <select id="group"><option value="file">File</option><option value="describe">Describe</option><option value="project">Project</option><option value="tag">Tag</option><option value="owner">Owner</option><option value="area">Area</option><option value="none">None</option></select></label>'+
'<label class="sub">Sort <select id="sort"><option value="status">Status</option><option value="duration">Duration</option><option value="unstable">Least stable</option><option value="name">Name</option><option value="file">File</option></select></label>'+
'<button class="btn" id="expand">Expand failures</button></div>'+
'<div id="list"></div></div>'+
'<div class="card"><h2>Environment</h2>'+envCard()+'</div>'+
'<p class="sub" style="text-align:center;margin-top:24px">Generated by dashboard-reporter · Playwright '+esc(R.env.playwright)+'</p>'+
'</div>';

// ---------- events ----------
document.querySelectorAll('[data-status]').forEach(c => c.onclick = () => { const s=c.dataset.status; state.status.has(s)?state.status.delete(s):state.status.add(s); update(); });
document.querySelectorAll('[data-kpi]').forEach(c => c.onclick = () => { state.status = new Set(c.dataset.kpi?[c.dataset.kpi]:[]); update(); toList(); });
let deb; document.getElementById('q').oninput = e => { clearTimeout(deb); deb = setTimeout(()=>{ state.q = e.target.value; update(); }, 150); };
document.getElementById('group').onchange = e => { state.group = e.target.value; update(); };
document.getElementById('sort').onchange = e => { state.sort = e.target.value; update(); };
document.getElementById('theme').onclick = () => { const n = document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=n; localStorage.setItem('pw-dash-theme',n); };
document.getElementById('expand').onclick = () => document.querySelectorAll('.test.o-failed,.test.o-flaky').forEach(d=>d.open=true);
document.getElementById('copyFailed').onclick = e => {
  const failed = T.filter(t=>t.outcome==='failed');
  if (!failed.length) { e.target.textContent = 'Nothing failed'; return; }
  const cmd = 'npx playwright test '+[...new Set(failed.map(t=>t.file+':'+t.line))].join(' ');
  navigator.clipboard.writeText(cmd).then(()=>{ e.target.textContent='Copied!'; setTimeout(()=>e.target.textContent='Copy re-run failed',1500); });
};
document.getElementById('csv').onclick = () => {
  const q = v => '"'+String(v??'').replace(/"/g,'""')+'"';
  const rows = [['file','line','project','describe','title','tags','owner','area','outcome','attempts','duration_ms','not_passing_runs','history_runs','error']].concat(
    T.map(t=>{ const s = stability(t); return [t.file,t.line,t.project,t.describePath.join(' > '),t.title,t.tags.join(' '),t.owner,t.area,t.outcome,t.attempts.length,Math.round(t.duration),s.bad,s.n,(t.attempts.flatMap(a=>a.errors)[0]?.message||'').split('\\n')[0]]; }));
  const blob = new Blob([rows.map(r=>r.map(q).join(',')).join('\\n')],{type:'text/csv'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'test-results.csv'; a.click();
};
document.addEventListener('click', e => {
  const tgt = e.target;
  if (tgt.dataset.test) { e.preventDefault(); openTest(tgt.dataset.test); }
  else if (tgt.dataset.group) { e.preventDefault(); state.status.clear(); state.group = tgt.dataset.group; state.q = tgt.dataset.key; update(); toList(); }
  else if (tgt.dataset.copy) { navigator.clipboard.writeText(tgt.dataset.copy); tgt.textContent='Copied!'; }
  else if (tgt.matches('.tabs button')) { const id = tgt.parentElement.dataset.tabs; tgt.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===tgt)); document.querySelectorAll('[data-pane="'+id+'"]').forEach(p=>p.hidden = p.dataset.i!==tgt.dataset.i); }
  else if (tgt.matches('.shots img')) { const lb = document.getElementById('lightbox'); lb.querySelector('img').src = tgt.src; lb.hidden = false; }
  else if (tgt.closest('#lightbox')) { document.getElementById('lightbox').hidden = true; }
});
// render test details only when opened (keeps big reports fast)
document.addEventListener('toggle', e => {
  const d = e.target; if (!d.classList?.contains('test') || !d.open) return;
  const body = d.querySelector('[data-lazy]'); if (!body || body.dataset.done) return;
  body.dataset.done = '1'; renderBody(body, byId.get(body.dataset.lazy));
}, true);
document.addEventListener('keydown', e => {
  if (e.key==='/' && document.activeElement.tagName!=='INPUT') { e.preventDefault(); document.getElementById('q').focus(); }
  if (e.key==='Escape') document.getElementById('lightbox').hidden = true;
});
window.addEventListener('hashchange', () => { readHash(); syncControls(); renderList(); });

update();

// ---------- live view: keep open tests and scroll position across refreshes ----------
const LIVE_KEY = 'pw-dash-live:' + R.startTime;
const kept = JSON.parse(sessionStorage.getItem(LIVE_KEY) || 'null');
if (kept) {
  sessionStorage.removeItem(LIVE_KEY);
  kept.open.forEach(id => { const d = document.getElementById(id); if (d) { d.closest('.group')?.setAttribute('open',''); d.open = true; } });
  setTimeout(() => scrollTo(0, kept.y), 50);
}
if (R.live) {
  const tick = () => {
    if (document.activeElement && document.activeElement.id === 'q') return setTimeout(tick, 3000);
    sessionStorage.setItem(LIVE_KEY, JSON.stringify({ open:[...document.querySelectorAll('details.test[open]')].map(d=>d.id), y:scrollY }));
    location.reload();
  };
  setTimeout(tick, 3000);
}
})();
`;
