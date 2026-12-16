#!/usr/bin/env bun
/**
 * Sequential UX acceptance campaign.
 *
 * Runs every spec in `specs/` exactly the way the suite is meant to run - one
 * worker, one spec at a time - but in small chunks so a Chromium or server
 * crash costs one chunk instead of the whole run. Each chunk:
 *
 *   1. gets its own data directory and Playwright output directory,
 *   2. starts one Elysia server (through the config's webServer) and one
 *      Chromium, runs the specs, then tears both down,
 *   3. writes a Playwright JSON report and a log,
 *   4. is folded into `ledger.json` so the campaign resumes where it stopped.
 *
 * Usage (from `ux_playwright/`):
 *
 *   PATH=/workspace/.bun/bin:$PATH bun scripts/run-campaign.ts \
 *     --out .campaign --chunk-size 5
 *
 * Options:
 *   --out <dir>        campaign directory (default `.campaign`)
 *   --chunk-size <n>   specs per invocation (default 5)
 *   --limit <n>        stop after n chunks in this process (default: all)
 *   --spec-file <p>    only run specs listed in this file (one path per line)
 *   --timeout <min>    hard wall clock per chunk (default 60)
 *   --port <n>         server port (default 4316)
 *   --retries <n>      Playwright retries per test (default 0)
 *   --max-attempts <n> chunk attempts per spec before it is parked (default 2)
 *   --requeue-failed  forget every spec with unexpected failures so the next
 *                     run retries it (refuses while a campaign is running)
 *   --requeue <text>  forget every spec whose path contains <text>
 */
import { spawn, spawnSync } from 'node:child_process';
import {
  appendFileSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const SUITE_ROOT = resolve(import.meta.dirname, '..');
const SPECS_ROOT = join(SUITE_ROOT, 'specs');
const PLAYWRIGHT_CLI = join(SUITE_ROOT, 'node_modules/@playwright/test/cli.js');

interface Args {
  out: string;
  chunkSize: number;
  limit: number;
  specFile?: string;
  timeoutMinutes: number;
  port: number;
  retries: number;
  maxAttempts: number;
  requeueFailed: boolean;
  requeue?: string;
}

function parseArgs(argv: readonly string[]): Args {
  const args: Args = {
    out: join(SUITE_ROOT, '.campaign'),
    chunkSize: 5,
    limit: Number.POSITIVE_INFINITY,
    timeoutMinutes: 60,
    port: 4316,
    retries: 0,
    maxAttempts: 2,
    requeueFailed: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    const value = (): string => {
      index += 1;
      const next = argv[index];
      if (next === undefined) throw new Error(`${flag} needs a value`);
      return next;
    };
    switch (flag) {
      case '--out':
        args.out = resolve(value());
        break;
      case '--chunk-size':
        args.chunkSize = Number(value());
        break;
      case '--limit':
        args.limit = Number(value());
        break;
      case '--spec-file':
        args.specFile = resolve(value());
        break;
      case '--timeout':
        args.timeoutMinutes = Number(value());
        break;
      case '--port':
        args.port = Number(value());
        break;
      case '--retries':
        args.retries = Number(value());
        break;
      case '--max-attempts':
        args.maxAttempts = Number(value());
        break;
      case '--requeue-failed':
        args.requeueFailed = true;
        break;
      case '--requeue':
        args.requeue = value();
        break;
      default:
        throw new Error(`unknown option ${flag}`);
    }
  }
  return args;
}

interface Counts {
  expected: number;
  unexpected: number;
  flaky: number;
  skipped: number;
}

interface SpecEntry {
  status: 'done' | 'error-final';
  counts: Counts;
  durationMs: number;
  chunk: number;
  attempt: number;
  json: string;
  at: string;
}

interface ChunkEntry {
  index: number;
  startedAt: string;
  finishedAt?: string;
  specs: string[];
  status?: 'done' | 'crashed' | 'timeout' | 'interrupted';
  exitCode?: number;
  json?: string;
  log?: string;
}

interface Ledger {
  version: 1;
  campaign: string;
  startedAt: string;
  updatedAt: string;
  chunks: ChunkEntry[];
  specs: Record<string, SpecEntry>;
  /** Retry accounting for specs a crashed chunk never reported on. */
  attempts: Record<string, number>;
}

function listSpecs(specFile?: string): string[] {
  if (specFile !== undefined) {
    return readFileSync(specFile, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => line.replace(/^ux_playwright\//, '').replace(/^specs\//, ''))
      .map((line) => join(SPECS_ROOT, line))
      .filter((path) => existsSync(path));
  }
  const specs: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.e2e.ts')) specs.push(path);
    }
  };
  walk(SPECS_ROOT);
  return specs.sort();
}

function loadLedger(path: string, campaign: string): Ledger {
  if (existsSync(path)) {
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as Ledger;
    if (parsed.version === 1) {
      parsed.attempts ??= {};
      return parsed;
    }
  }
  return {
    version: 1,
    campaign,
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    chunks: [],
    specs: {},
    attempts: {},
  };
}

function saveLedger(path: string, ledger: Ledger): void {
  ledger.updatedAt = new Date().toISOString();
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(ledger, null, 2)}\n`);
  renameSync(tmp, path);
}

function log(message: string): void {
  process.stdout.write(`[campaign ${new Date().toISOString()}] ${message}\n`);
}

function memAvailableMiB(): number {
  try {
    const meminfo = readFileSync('/proc/meminfo', 'utf8');
    const match = /MemAvailable:\s+(\d+) kB/.exec(meminfo);
    return match?.[1] === undefined ? Number.POSITIVE_INFINITY : Number(match[1]) / 1024;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

async function waitForMemory(minMiB: number): Promise<void> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const available = memAvailableMiB();
    if (available >= minMiB) return;
    log(`only ${Math.round(available)} MiB available; waiting for memory`);
    await new Promise((done) => setTimeout(done, 60_000));
  }
}

function killGroup(pid: number, signal: NodeJS.Signals): void {
  try {
    process.kill(-pid, signal);
  } catch {
    try {
      process.kill(pid, signal);
    } catch {
      // already gone
    }
  }
}

/** Kill a leftover server by its unique data-directory path. */
function killStrayServers(dataDir: string): void {
  const result = spawnSync('pkill', ['-f', `--data-dir.*${dataDir}`], {
    stdio: 'ignore',
  });
  if (result.status === 0) log(`killed a stray server for ${dataDir}`);
}

/**
 * Kill Chromium trees left behind by a crashed attempt. The per-chunk TMPDIR
 * makes the profile path unique to this chunk, so the match cannot hit another
 * Playwright suite running elsewhere.
 */
function killStrayBrowsers(tmpDir: string): void {
  const profile = `${tmpDir}/playwright_chromiumdev_profile`;
  const result = spawnSync('pkill', ['-f', profile], { stdio: 'ignore' });
  if (result.status === 0) log(`killed a stray Chromium tree under ${tmpDir}`);
}

interface SpecResult {
  counts: Counts;
  durationMs: number;
}

function collectSpecs(node: unknown, into: Map<string, SpecResult>): void {
  if (node === null || typeof node !== 'object') return;
  const suite = node as {
    file?: string;
    specs?: readonly { tests?: readonly { status?: string; results?: readonly { duration?: number }[] }[] }[];
    suites?: readonly unknown[];
  };
  const file = suite.file;
  if (file !== undefined && suite.specs !== undefined) {
    let entry = into.get(file);
    if (entry === undefined) {
      entry = {
        counts: { expected: 0, unexpected: 0, flaky: 0, skipped: 0 },
        durationMs: 0,
      };
      into.set(file, entry);
    }
    for (const spec of suite.specs) {
      for (const test of spec.tests ?? []) {
        const status = test.status ?? 'unexpected';
        if (
          status === 'expected' ||
          status === 'unexpected' ||
          status === 'flaky' ||
          status === 'skipped'
        ) {
          entry.counts[status] += 1;
        } else {
          entry.counts.unexpected += 1;
        }
        for (const result of test.results ?? []) entry.durationMs += result.duration ?? 0;
      }
    }
  }
  for (const child of suite.suites ?? []) collectSpecs(child, into);
}

async function runChunk(
  args: Args,
  ledger: Ledger,
  ledgerPath: string,
  index: number,
  specs: readonly string[],
): Promise<boolean> {
  const slot = String(index).padStart(3, '0');
  const dirs = {
    data: join(args.out, 'data', `chunk-${slot}`),
    tmp: join(args.out, 'tmp', `chunk-${slot}`),
    artifacts: join(args.out, 'artifacts', `chunk-${slot}`),
    json: join(args.out, 'json', `chunk-${slot}.json`),
    log: join(args.out, 'logs', `chunk-${slot}.log`),
  };
  for (const directory of [
    dirs.data,
    dirs.tmp,
    dirs.artifacts,
    dirname(dirs.json),
    dirname(dirs.log),
  ]) {
    mkdirSync(directory, { recursive: true });
  }
  killStrayBrowsers(dirs.tmp);
  const chunk: ChunkEntry = {
    index,
    startedAt: new Date().toISOString(),
    specs: specs.map((spec) => relative(SUITE_ROOT, spec)),
  };
  ledger.chunks.push(chunk);
  saveLedger(ledgerPath, ledger);

  const logFd = openSync(dirs.log, 'a');
  const env = {
    ...process.env,
    UX_E2E_PORT: String(args.port),
    UX_E2E_DATA_DIR: dirs.data,
    UX_E2E_OUTPUT_DIR: dirs.artifacts,
    UX_E2E_GLOBAL_TIMEOUT_MS: String((args.timeoutMinutes - 5) * 60_000),
    UX_E2E_RETRIES: String(args.retries),
    UX_E2E_EXTERNAL_SERVER: '0',
    // Keep Chromium's profile and shared scratch off the small tmpfs and under
    // a path unique to this chunk, so leftovers can be killed precisely.
    TMPDIR: dirs.tmp,
    // The JSON reporter writes here while the list reporter streams to the log.
    PLAYWRIGHT_JSON_OUTPUT_NAME: dirs.json,
  };
  // `detached` puts the whole tree (Playwright, the web server, Chromium) in
  // its own process group so a timeout kills all of it, not just the runner.
  const child = spawn(
    'node',
    [
      PLAYWRIGHT_CLI,
      'test',
      ...specs.map((spec) => relative(SUITE_ROOT, spec)),
      '--add-reporter=json',
      '--workers=1',
    ],
    { cwd: SUITE_ROOT, env, stdio: ['ignore', logFd, logFd], detached: true },
  );
  const childPid = child.pid ?? 0;
  let timedOut = false;
  const watchdog = setTimeout(() => {
    timedOut = true;
    log(`chunk ${index} exceeded ${args.timeoutMinutes} min; killing it`);
    killGroup(childPid, 'SIGKILL');
  }, args.timeoutMinutes * 60_000);

  const exitCode = await new Promise<number>((done) => {
    child.on('exit', (code, signal) => done(code ?? (signal === null ? 1 : 128)));
    child.on('error', () => done(1));
  });
  clearTimeout(watchdog);
  closeSync(logFd);

  chunk.finishedAt = new Date().toISOString();
  chunk.exitCode = exitCode;
  chunk.json = relative(SUITE_ROOT, dirs.json);
  chunk.log = relative(SUITE_ROOT, dirs.log);
  chunk.status = timedOut ? 'timeout' : exitCode === 0 || exitCode === 1 ? 'done' : 'crashed';

  // Keep the server log, then drop the chunk's data directory.
  const serverLog = join(dirs.data, 'server.log');
  if (existsSync(serverLog)) {
    try {
      appendFileSync(dirs.log, `\n--- server log ---\n${readFileSync(serverLog, 'utf8')}`);
    } catch {
      // best effort
    }
  }
  rmSync(dirs.data, { recursive: true, force: true });
  rmSync(dirs.tmp, { recursive: true, force: true });

  let parsed = false;
  if (chunk.status === 'done') {
    try {
      const report = JSON.parse(readFileSync(dirs.json, 'utf8')) as { suites?: unknown };
      const results = new Map<string, SpecResult>();
      for (const suite of (report.suites ?? []) as unknown[]) collectSpecs(suite, results);
      for (const spec of specs) {
        const key = relative(SPECS_ROOT, spec);
        const result = results.get(key);
        if (result === undefined) {
          // The chunk finished but said nothing about this spec: count the
          // attempt so a spec that never loads cannot be retried forever.
          const attempts = (ledger.attempts[key] ?? 0) + 1;
          ledger.attempts[key] = attempts;
          if (attempts >= args.maxAttempts) {
            ledger.specs[key] = {
              status: 'error-final',
              counts: { expected: 0, unexpected: 0, flaky: 0, skipped: 0 },
              durationMs: 0,
              chunk: index,
              attempt: attempts,
              json: '',
              at: new Date().toISOString(),
            };
          }
          continue;
        }
        const previous = ledger.specs[key];
        ledger.specs[key] = {
          status: 'done',
          counts: result.counts,
          durationMs: Math.round(result.durationMs),
          chunk: index,
          attempt: (previous?.attempt ?? 0) + 1,
          json: chunk.json ?? '',
          at: new Date().toISOString(),
        };
      }
      parsed = results.size > 0;
    } catch (error) {
      log(`chunk ${index}: could not parse JSON report: ${String(error)}`);
    }
  }

  if (!parsed) {
    chunk.status = chunk.status === 'timeout' ? 'timeout' : 'crashed';
    for (const spec of specs) {
      const key = relative(SPECS_ROOT, spec);
      const attempts = (ledger.attempts[key] ?? 0) + 1;
      ledger.attempts[key] = attempts;
      if (attempts >= args.maxAttempts) {
        ledger.specs[key] = {
          status: 'error-final',
          counts: { expected: 0, unexpected: 0, flaky: 0, skipped: 0 },
          durationMs: 0,
          chunk: index,
          attempt: attempts,
          json: '',
          at: new Date().toISOString(),
        };
      }
    }
  }

  saveLedger(ledgerPath, ledger);
  log(
    `chunk ${index}: ${chunk.status} (exit ${exitCode}) - ${specs.length} spec(s) -> ${relative(SUITE_ROOT, dirs.json)}`,
  );
  return parsed;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  mkdirSync(args.out, { recursive: true });
  const ledgerPath = join(args.out, 'ledger.json');
  const lockPath = join(args.out, 'runner.lock');
  if (existsSync(lockPath)) {
    const holder = Number(readFileSync(lockPath, 'utf8').trim());
    let alive = false;
    if (Number.isInteger(holder) && holder > 0) {
      try {
        process.kill(holder, 0);
        alive = true;
      } catch {
        alive = false;
      }
    }
    if (alive) throw new Error(`campaign already running as pid ${holder}`);
  }
  writeFileSync(lockPath, String(process.pid));

  const ledger = loadLedger(ledgerPath, args.out);

  if (args.requeueFailed || args.requeue !== undefined) {
    let count = 0;
    for (const [key, entry] of Object.entries(ledger.specs)) {
      const failed =
        entry.counts.unexpected > 0 || entry.status === 'error-final';
      const matches =
        (args.requeue === undefined || key.includes(args.requeue)) &&
        (!args.requeueFailed || failed);
      if (!matches) continue;
      delete ledger.specs[key];
      delete ledger.attempts[key];
      count += 1;
    }
    saveLedger(ledgerPath, ledger);
    log(`requeued ${count} spec(s)`);
  }

  const allSpecs = listSpecs(args.specFile);
  const pending = allSpecs.filter((spec) => {
    const key = relative(SPECS_ROOT, spec);
    return (
      ledger.specs[key] === undefined && (ledger.attempts[key] ?? 0) < args.maxAttempts
    );
  });
  log(
    `${allSpecs.length} spec(s) in scope, ${pending.length} pending, chunk size ${args.chunkSize}`,
  );

  let chunksRun = 0;
  for (let offset = 0; offset < pending.length; offset += args.chunkSize) {
    if (chunksRun >= args.limit) break;
    const specs = pending.slice(offset, offset + args.chunkSize);
    await waitForMemory(2048);
    const index = ledger.chunks.length;
    try {
      await runChunk(args, ledger, ledgerPath, index, specs);
    } catch (error) {
      log(`chunk ${index} threw: ${String(error)}`);
    }
    killStrayServers(join(args.out, 'data', `chunk-${String(index).padStart(3, '0')}`));
    chunksRun += 1;
  }
  log('campaign runner finished');
  rmSync(lockPath, { force: true });
}

process.on('SIGINT', () => {
  log('interrupted');
  process.exit(130);
});
process.on('SIGTERM', () => {
  log('terminated');
  process.exit(143);
});

await main();
