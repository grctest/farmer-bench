#!/usr/bin/env bun
/**
 * Fold campaign results into `gameplay_ux_reports/`.
 *
 * Every spec mirrors one prompt and every prompt has one report, so a spec's
 * Playwright JSON result maps to exactly one report. For each completed spec
 * this writes (or refreshes) a marked `## Test run evidence` section: the run
 * line, one row per test with the observed outcome, and `New truth` bullets for
 * the things a later session must not miss - real failures, stale gap markers
 * that now pass, and probe annotations.
 *
 * The section is delimited by HTML comments, so re-running the script replaces
 * it instead of appending. Hand-written evidence sections without markers are
 * left alone unless `--force` is passed.
 *
 * Usage (from `ux_playwright/`):
 *   PATH=/workspace/.bun/bin:$PATH bun scripts/enhance-reports.ts \
 *     --campaign .campaign [--reports ../gameplay_ux_reports] [--force]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const SUITE_ROOT = resolve(import.meta.dirname, '..');
const REPO_ROOT = resolve(SUITE_ROOT, '..');

const START = '<!-- test-run-evidence:start -->';
const END = '<!-- test-run-evidence:end -->';

interface Args {
  campaign: string;
  reports: string;
  force: boolean;
  watch: boolean;
  intervalSeconds: number;
  only?: string;
}

function parseArgs(argv: readonly string[]): Args {
  const args: Args = {
    campaign: join(SUITE_ROOT, '.campaign'),
    reports: join(REPO_ROOT, 'gameplay_ux_reports'),
    force: false,
    watch: false,
    intervalSeconds: 120,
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
      case '--campaign':
        args.campaign = resolve(value());
        break;
      case '--reports':
        args.reports = resolve(value());
        break;
      case '--only':
        args.only = value();
        break;
      case '--force':
        args.force = true;
        break;
      case '--watch':
        args.watch = true;
        break;
      case '--interval':
        args.intervalSeconds = Number(value());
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

interface LedgerSpec {
  status: string;
  attempt?: number;
  counts: Counts;
  durationMs: number;
  json: string;
  at: string;
}

interface LedgerChunk {
  index: number;
  startedAt: string;
  status?: string;
  specs: string[];
  log?: string;
}

interface Ledger {
  specs: Record<string, LedgerSpec>;
  chunks?: LedgerChunk[];
}

interface Annotation {
  type: string;
  description?: string;
}

interface Attachment {
  name: string;
  path?: string;
}

interface TestResult {
  status: string;
  duration?: number;
  errors?: { message?: string; location?: { file?: string; line?: number } }[];
  attachments?: Attachment[];
}

interface TestEntry {
  title?: string;
  status: string;
  annotations?: Annotation[];
  results?: TestResult[];
}

interface SpecEntry {
  title: string;
  tests: TestEntry[];
}

function collectSpecs(node: unknown, file: string, into: SpecEntry[]): void {
  if (node === null || typeof node !== 'object') return;
  const suite = node as {
    file?: string;
    specs?: readonly { title?: string; tests?: readonly TestEntry[] }[];
    suites?: readonly unknown[];
  };
  if (suite.file === file) {
    for (const spec of suite.specs ?? []) {
      const title = spec.title ?? '';
      if (into.some((entry) => entry.title === title)) continue;
      into.push({ title, tests: [...(spec.tests ?? [])] });
    }
  }
  for (const child of suite.suites ?? []) collectSpecs(child, file, into);
}

const ANSI = /\u001b\[[0-9;]*m/g;

function cleanLine(line: string): string {
  return line
    .replace(ANSI, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstErrorLines(result: TestResult, limit: number): string[] {
  const message = result.errors?.[0]?.message ?? '';
  const lines = message
    .split('\n')
    .map(cleanLine)
    .filter((line) => line.length > 0);
  const picked: string[] = [];
  for (const line of lines) {
    if (line.startsWith('at ') || line.startsWith('attachment #')) continue;
    if (line.startsWith('Call log:')) break;
    if (picked.includes(line)) continue;
    picked.push(line);
    if (picked.length >= limit) break;
  }
  return picked;
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

function shortLabel(title: string): string {
  const clean = title.replace(/\.$/, '');
  if (clean.length <= 88) return clean;
  const cut = clean.slice(0, 88);
  const boundary = cut.lastIndexOf(' ');
  return `${cut.slice(0, boundary > 40 ? boundary : 88)}…`;
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ').trim();
}

function artifactPaths(result: TestResult): string[] {
  return (result.attachments ?? [])
    .map((attachment) => attachment.path)
    .filter((path): path is string => typeof path === 'string')
    .map((path) => relative(REPO_ROOT, path));
}

interface Row {
  label: string;
  outcome: string;
  evidence: string;
  truth?: string;
}

function rowFor(specTitle: string, test: TestEntry): Row {
  const label = shortLabel(specTitle);
  const result = test.results?.[0];
  const failAnnotation = (test.annotations ?? []).find((a) => a.type === 'fail');
  const leakAnnotations = (test.annotations ?? []).filter((a) => a.type === 'known-leak');
  const gap = failAnnotation?.description ?? '';

  if (test.status === 'skipped' || result?.status === 'skipped') {
    const skipAnnotation = (test.annotations ?? []).find((a) => a.type === 'skip');
    return {
      label,
      outcome: 'skipped',
      evidence: skipAnnotation?.description ?? gap ?? 'skipped by the test',
    };
  }
  if (test.status === 'flaky') {
    return {
      label,
      outcome: 'FLAKY',
      evidence: `passed after ${String((test.results?.length ?? 1) - 1)} retr${(test.results?.length ?? 1) - 1 === 1 ? 'y' : 'ies'}`,
    };
  }
  if (test.status === 'unexpected') {
    const lines = result === undefined ? [] : firstErrorLines(result, 4);
    const message = clip(lines.join(' · '), 360);
    if (result?.status === 'passed') {
      return {
        label,
        outcome: 'UNEXPECTED PASS',
        evidence: 'the known gap now passes - the test.fail marker is stale',
        truth: `\`${label}\` was marked as a known gap but now passes; re-verify the surface and remove the marker.`,
      };
    }
    const artifacts = result === undefined ? [] : artifactPaths(result);
    return {
      label,
      outcome: 'UNEXPECTED FAIL',
      evidence: `${message || 'failed without a message'}${artifacts.length > 0 ? ` (artifact: ${artifacts.join(', ')})` : ''}`,
      truth: `\`${label}\` fails before its gap marker: ${message || 'no error message'}.`,
    };
  }
  if (result?.status === 'failed' && failAnnotation !== undefined) {
    const lines = firstErrorLines(result, 2);
    const assertion = lines[0] === undefined ? '' : ` [assertion: ${lines[0]}]`;
    return { label, outcome: 'gap holds', evidence: `${gap || 'expected failure'}${assertion}` };
  }
  const leak = leakAnnotations.map((a) => a.description ?? '').join('; ');
  if (leak.length > 0) {
    return {
      label,
      outcome: 'verified',
      evidence: `passed end to end; probe annotation: ${leak}`,
      truth: `Probe annotation on \`${label}\`: ${leak}`,
    };
  }
  return { label, outcome: 'verified', evidence: 'passed end to end' };
}

function crashSectionFor(
  specKey: string,
  date: string,
  reason: string,
  logPath?: string,
): string {
  return [
    START,
    '## Test run evidence',
    '',
    `> ${date} · \`ux_playwright/specs/${specKey}\` · CRASHED · 0 expected · 0 unexpected · 0 flaky · 0 s · seed per test, Guided Farm, slot 1`,
    '',
    '| Test | Outcome | Evidence |',
    '|---|---|---|',
    `| whole spec | CRASHED (hard failure) | ${cell(reason)}${logPath === undefined ? '' : `; log: \`${cell(logPath)}\``} |`,
    '',
    `- **New truth** - the run crashed on this spec; treat it as a hard failure until a later attempt produces a report.`,
    END,
  ].join('\n');
}

function sectionFor(
  specKey: string,
  ledgerSpec: LedgerSpec,
  tests: readonly SpecEntry[],
): string {
  const date = ledgerSpec.at.slice(0, 10);
  const seconds = Math.round(ledgerSpec.durationMs / 1000);
  const { expected, unexpected, flaky, skipped } = ledgerSpec.counts;
  const runLine = [
    date,
    `\`ux_playwright/specs/${specKey}\``,
    `${expected} expected`,
    `${unexpected} unexpected`,
    `${flaky} flaky`,
    ...(skipped > 0 ? [`${skipped} skipped`] : []),
    `${seconds} s`,
    'seed per test, Guided Farm, slot 1',
  ].join(' · ');

  const rows = tests.flatMap((spec) =>
    spec.tests.map((test) => rowFor(spec.title, test)),
  );
  const table = [
    '| Test | Outcome | Evidence |',
    '|---|---|---|',
    ...rows.map((row) => `| ${cell(row.label)} | ${row.outcome} | ${cell(row.evidence)} |`),
  ];
  const truths = rows
    .map((row) => row.truth)
    .filter((truth): truth is string => truth !== undefined)
    .map((truth) => `- **New truth** - ${truth}`);

  return [
    START,
    '## Test run evidence',
    '',
    `> ${runLine}`,
    '',
    ...table,
    '',
    ...(truths.length > 0 ? [...truths, ''] : []),
    END,
  ].join('\n');
}

function preservedNotes(previousBlock: string): string {
  const notes = previousBlock.indexOf('\n### Notes\n');
  return notes === -1 ? '' : previousBlock.slice(notes).trimEnd();
}

function replaceSection(markdown: string, section: string, force: boolean): string | null {
  const start = markdown.indexOf(START);
  const end = markdown.indexOf(END);
  if (start !== -1 && end > start) {
    const notes = preservedNotes(markdown.slice(start + START.length, end));
    const body =
      notes.length === 0
        ? section
        : section.replace(`\n${END}`, `\n\n${notes}\n${END}`);
    return `${markdown.slice(0, start)}${body}${markdown.slice(end + END.length)}`;
  }
  const heading = /\n## Test run evidence\n/.exec(markdown);
  if (heading !== null && !force) return null;
  if (heading !== null) {
    const from = heading.index + 1;
    const next = markdown.indexOf('\n## ', from + 1);
    const to = next === -1 ? markdown.length : next + 1;
    return `${markdown.slice(0, from)}${section}\n\n${markdown.slice(to)}`;
  }
  const anchor = markdown.indexOf('\n## What the prompt asks for\n');
  if (anchor === -1) return null;
  return `${markdown.slice(0, anchor + 1)}${section}\n\n${markdown.slice(anchor + 1)}`;
}

interface PassResult {
  updated: number;
  skipped: number;
  missing: number;
}

function enhanceOnce(args: Args): PassResult {
  const ledger = JSON.parse(
    readFileSync(join(args.campaign, 'ledger.json'), 'utf8'),
  ) as Ledger;
  const done = Object.entries(ledger.specs)
    .filter(([, entry]) => entry.status === 'done' && entry.json.length > 0)
    .filter(([spec]) => (args.only === undefined ? true : spec.includes(args.only)))
    .sort(([a], [b]) => a.localeCompare(b));

  // Cache parsed JSON reports by path: one report holds a whole chunk.
  const reports = new Map<string, { suites?: unknown[] }>();
  const getTests = (jsonPath: string, specKey: string): SpecEntry[] => {
    if (!reports.has(jsonPath)) {
      reports.set(
        jsonPath,
        JSON.parse(readFileSync(join(SUITE_ROOT, jsonPath), 'utf8')) as {
          suites?: unknown[];
        },
      );
    }
    const parsed = reports.get(jsonPath);
    const collected: SpecEntry[] = [];
    for (const suite of parsed?.suites ?? []) collectSpecs(suite, specKey, collected);
    return collected;
  };

  let updated = 0;
  let skipped = 0;
  let missing = 0;

  const write = (specKey: string, section: string): void => {
    const reportPath = join(args.reports, specKey.replace(/\.e2e\.ts$/, '.md'));
    if (!existsSync(reportPath)) {
      missing += 1;
      return;
    }
    const markdown = readFileSync(reportPath, 'utf8');
    const next = replaceSection(markdown, section, args.force);
    if (next === null) {
      skipped += 1;
      return;
    }
    if (next !== markdown) {
      writeFileSync(reportPath, next);
      updated += 1;
    }
  };

  for (const [specKey, entry] of done) {
    write(specKey, sectionFor(specKey, entry, getTests(entry.json, specKey)));
  }

  // Crashes and parked specs are hard failures, not silent omissions.
  const doneKeys = new Set(done.map(([specKey]) => specKey));
  const crashes = new Map<string, { date: string; reason: string; log?: string }>();
  for (const chunk of ledger.chunks ?? []) {
    if (
      chunk.status !== 'crashed' &&
      chunk.status !== 'timeout' &&
      chunk.status !== 'interrupted'
    ) {
      continue;
    }
    for (const spec of chunk.specs) {
      const key = spec.replace(/^specs\//, '');
      if (doneKeys.has(key)) continue;
      crashes.set(key, {
        date: chunk.startedAt.slice(0, 10),
        reason: `chunk ${chunk.index} ended as ${chunk.status} before a JSON report was written`,
        ...(chunk.log === undefined ? {} : { log: chunk.log }),
      });
    }
  }
  for (const [specKey, entry] of Object.entries(ledger.specs)) {
    if (entry.status !== 'error-final' || doneKeys.has(specKey)) continue;
    crashes.set(specKey, {
      date: entry.at.slice(0, 10),
      reason: `parked after ${entry.attempt} attempt(s) with no usable report`,
    });
  }
  for (const [specKey, crash] of crashes) {
    write(
      specKey,
      crashSectionFor(specKey, crash.date, crash.reason, crash.log),
    );
  }
  return { updated, skipped, missing };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (!args.watch) {
    const result = enhanceOnce(args);
    process.stdout.write(
      `enhanced ${result.updated} report(s), skipped ${result.skipped}, missing ${result.missing}\n`,
    );
    return;
  }
  process.stdout.write(
    `watching ${args.campaign} every ${args.intervalSeconds}s\n`,
  );
  for (;;) {
    try {
      const result = enhanceOnce(args);
      if (result.updated > 0) {
        process.stdout.write(
          `[${new Date().toISOString()}] enhanced ${result.updated} report(s)\n`,
        );
      }
    } catch (error) {
      process.stdout.write(`pass failed: ${String(error)}\n`);
    }
    await new Promise((done) => setTimeout(done, args.intervalSeconds * 1000));
  }
}

await main();
