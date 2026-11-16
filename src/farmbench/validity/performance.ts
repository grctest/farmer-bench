/** Defines performance budgets and measurement helpers for benchmark runs. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { createRun, endPhase } from '../engine/facade.ts';
import { buildObservation } from '../engine/observe.ts';
import { scoreFarmRun } from '../engine/scoring.ts';
import {
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
} from '../persistence/archive.ts';
import { writeRunManifest } from '../persistence/run-manifest.ts';
import { openRunStore } from '../persistence/run-store.ts';
import { ScriptedProvider } from '../providers/scripted.ts';
import { runProviderDay } from '../providers/session.ts';
import { createSession, invokeTool } from '../runner/dispatcher.ts';

/** Structured performance budget exchanged between performance callers. */
export interface PerformanceBudget {
  readonly label: string;
  readonly maxMs: number;
  readonly description: string;
}

// @lat: [[validity#Validity#Calibration and performance]]
/** Wall-clock budgets for hot paths; values are provisional guardrails. */
export const PERFORMANCE_BUDGETS: readonly PerformanceBudget[] = [
  { label: 'tick', maxMs: 50, description: 'single 12-system tick' },
  { label: 'observation', maxMs: 25, description: 'agent observation build' },
  { label: 'dispatch_round', maxMs: 100, description: 'one dispatcher round' },
  {
    label: 'provider_day',
    maxMs: 120_000,
    description: 'full provider day loop',
  },
  {
    label: 'catalog_load',
    maxMs: 2_000,
    description: 'full catalog bundle load',
  },
  { label: 'scoring', maxMs: 50, description: 'run scoring pass' },
];

/** Structured budget check exchanged between performance callers. */
export interface BudgetCheck {
  readonly label: string;
  readonly elapsedMs: number;
  readonly maxMs: number;
  readonly pass: boolean;
}

/** Checks one elapsed measurement against its named budget. */
export function checkBudget(label: string, elapsedMs: number): BudgetCheck {
  const budget = PERFORMANCE_BUDGETS.find((entry) => entry.label === label);
  if (budget === undefined) {
    throw new RangeError(`unknown performance budget: ${label}`);
  }
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    throw new RangeError(
      'elapsed milliseconds must be finite and non-negative',
    );
  }
  return {
    label,
    elapsedMs,
    maxMs: budget.maxMs,
    pass: elapsedMs <= budget.maxMs,
  };
}

/** Measures a synchronous function and checks its budget.
 *
 * One warmup call absorbs JIT/loading effects, then the median of four timed
 * calls is budgeted: single wall-clock samples are NTP-step-vulnerable and too
 * noisy for 1 m vs 10 m grid comparisons. performance.now() gives sub-ms
 * monotonic time; Date.now() must not be used for budgets.
 */
export function measureBudget<T>(
  label: string,
  fn: () => T,
  samples = 4,
): { readonly value: T; readonly check: BudgetCheck } {
  fn();
  let value = fn();
  const elapsed: number[] = [];
  for (let index = 0; index < Math.max(1, samples); index += 1) {
    const started = performance.now();
    value = fn();
    elapsed.push(performance.now() - started);
  }
  return { value, check: checkBudget(label, medianElapsed(elapsed)) };
}

/** Measures an async function and checks its budget (warmed up, median of samples). */
export async function measureBudgetAsync<T>(
  label: string,
  fn: () => Promise<T>,
  samples = 4,
): Promise<{ readonly value: T; readonly check: BudgetCheck }> {
  await fn();
  let value = await fn();
  const elapsed: number[] = [];
  for (let index = 0; index < Math.max(1, samples); index += 1) {
    const started = performance.now();
    value = await fn();
    elapsed.push(performance.now() - started);
  }
  return { value, check: checkBudget(label, medianElapsed(elapsed)) };
}

/** Median of sampled elapsed times, rounded up to whole budget milliseconds. */
function medianElapsed(elapsed: readonly number[]): number {
  const sorted = [...elapsed].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return Math.ceil(sorted[middle] ?? 0);
  }
  return Math.ceil(((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2);
}

/** Summarizes budget checks with an overall pass flag. */
export function summarizeBudgetChecks(checks: readonly BudgetCheck[]): {
  readonly pass: boolean;
  readonly failures: readonly string[];
} {
  return {
    pass: checks.every((check) => check.pass),
    failures: checks
      .filter((check) => !check.pass)
      .map(
        (check) => `${check.label}: ${check.elapsedMs}ms > ${check.maxMs}ms`,
      ),
  };
}

/** Structured performance suite result exchanged between performance callers. */
export interface PerformanceSuiteResult {
  readonly checks: readonly BudgetCheck[];
  readonly pass: boolean;
  readonly failures: readonly string[];
}

/**
 * Measures the hot paths named by with the shipped catalogs. The first
 * call includes catalog loading; repeated calls still exercise state creation.
 */
export async function runPerformanceSuite(): Promise<PerformanceSuiteResult> {
  const checks: BudgetCheck[] = [];
  const catalogLoad = await measureBudgetAsync('catalog_load', () =>
    loadCatalogBundle(),
  );
  checks.push(catalogLoad.check);
  const catalog = catalogLoad.value;
  // Build the run OUTSIDE the timing window: the tick budget must measure one
  // endPhase, not catalog loading + state construction.
  const baseRun = await createRun({ seed: 'performance', catalog });
  const ticked = await measureBudgetAsync('tick', async () =>
    endPhase(baseRun),
  );
  checks.push(ticked.check);
  const run = ticked.value;
  checks.push(
    measureBudget('observation', () => buildObservation(run.state)).check,
  );
  checks.push(
    measureBudget('scoring', () => scoreFarmRun(run.state, run.state)).check,
  );
  // Dispatcher round: one tool call through a fresh session (a get_* read, so
  // the measurement does not mutate farm state).
  const dispatch = await measureBudgetAsync('dispatch_round', async () => {
    const session = createSession(baseRun);
    return invokeTool(session, 'get_observation');
  });
  checks.push(dispatch.check);
  // Provider day: a full scripted day loop against a fresh session.
  const providerDay = await measureBudgetAsync('provider_day', async () => {
    const session = createSession(baseRun);
    return runProviderDay(session, new ScriptedProvider([]), {
      model: 'performance-scripted',
    });
  });
  checks.push(providerDay.check);
  const summary = summarizeBudgetChecks(checks);
  return { checks, pass: summary.pass, failures: summary.failures };
}

/** One benchmark-shaped workload sample with wall/CPU/heap evidence. */
export interface PerformanceSample {
  readonly label: string;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly maxMs: number;
  readonly samplesMs: readonly number[];
  readonly cpuUserMs: number;
  readonly cpuSystemMs: number;
  readonly heapDeltaBytes: number;
  readonly category: 'engine' | 'persistence' | 'provider' | 'archive';
}

/** Benchmark-shaped profile result: percentiles, CPU, heap, and machine metadata. */
export interface PerformanceProfile {
  readonly schemaVersion: 1;
  readonly generatedAt: string;
  readonly platform: string;
  readonly nodeVersion: string;
  readonly warmupSamples: number;
  readonly timedSamples: number;
  readonly samples: readonly PerformanceSample[];
}

/** Sorts and returns p50/p95/max without letting one noisy sample decide. */
function percentiles(values: readonly number[]): {
  readonly p50: number;
  readonly p95: number;
  readonly max: number;
} {
  const sorted = [...values].sort((left, right) => left - right);
  const at = (fraction: number): number => {
    if (sorted.length === 0) return 0;
    const index = Math.min(
      sorted.length - 1,
      Math.max(0, Math.ceil(fraction * sorted.length) - 1),
    );
    return sorted[index] ?? 0;
  };
  return {
    p50: Math.ceil(at(0.5)),
    p95: Math.ceil(at(0.95)),
    max: Math.ceil(sorted[sorted.length - 1] ?? 0),
  };
}

/** Runs warmups plus N timed samples for a benchmark-shaped workload. */
export async function measureProfile(
  label: string,
  category: PerformanceSample['category'],
  fn: () => Promise<void> | void,
  options: { readonly warmupSamples?: number; readonly samples?: number } = {},
): Promise<PerformanceSample> {
  const warmups = Math.max(0, options.warmupSamples ?? 2);
  const count = Math.max(1, options.samples ?? 10);
  for (let index = 0; index < warmups; index += 1) await fn();
  const samplesMs: number[] = [];
  let cpuUserMs = 0;
  let cpuSystemMs = 0;
  const heapBefore = process.memoryUsage().heapUsed;
  let heapAfter = heapBefore;
  for (let index = 0; index < count; index += 1) {
    const cpuBefore = process.cpuUsage();
    const started = performance.now();
    await fn();
    samplesMs.push(performance.now() - started);
    const cpu = process.cpuUsage(cpuBefore);
    cpuUserMs += cpu.user / 1000;
    cpuSystemMs += cpu.system / 1000;
    heapAfter = process.memoryUsage().heapUsed;
  }
  return {
    label,
    ...(() => {
      const p = percentiles(samplesMs);
      return { p50Ms: p.p50, p95Ms: p.p95, maxMs: p.max };
    })(),
    samplesMs,
    cpuUserMs: Math.ceil(cpuUserMs),
    cpuSystemMs: Math.ceil(cpuSystemMs),
    heapDeltaBytes: heapAfter - heapBefore,
    category,
  };
}

/**
 * B-14/PF-13 benchmark-shaped suite: full scoring, phase persistence,
 * archive write/verify, manifest write/verify, plus a provider day. Results
 * report p50/p95/max, CPU time, heap delta, and machine/run metadata.
 */
export async function runPerformanceProfile(
  options: { readonly samples?: number; readonly warmupSamples?: number } = {},
): Promise<PerformanceProfile> {
  const samples = Math.max(1, options.samples ?? 8);
  const warmupSamples = Math.max(0, options.warmupSamples ?? 2);
  const catalog = await loadCatalogBundle();
  const run = await createRun({ seed: 'performance-profile', catalog });
  const temp = await mkdtemp(join(tmpdir(), 'farmbench-perf-'));
  const store = openRunStore(join(temp, 'run.sqlite'));
  let tick = 0;
  store.createRun(
    {
      runId: 'perf-run',
      seed: run.seed,
      catalogHash: run.catalogHash,
      createdAt: '2026-01-01T00:00:00.000Z',
      status: 'running',
    },
    run.state,
  );
  const rows: PerformanceSample[] = [];
  try {
    rows.push(
      await measureProfile(
        'scoring_full',
        'engine',
        () => {
          scoreFarmRun(run.state, run.state);
        },
        { warmupSamples, samples },
      ),
    );
    rows.push(
      await measureProfile(
        'phase_commit',
        'persistence',
        () => {
          tick += 1;
          store.commitPhase(
            'perf-run',
            1,
            'morning',
            tick,
            { tick },
            { ...run.state, clock: { ...run.state.clock, ticks: tick } },
          );
        },
        { warmupSamples, samples },
      ),
    );
    rows.push(
      await measureProfile(
        'archive_write',
        'archive',
        async () => {
          await writeRunArchiveManifest(temp, 'perf-run');
        },
        { warmupSamples, samples },
      ),
    );
    rows.push(
      await measureProfile(
        'archive_verify',
        'archive',
        async () => {
          await verifyRunArchiveManifest(temp, 'perf-run');
        },
        { warmupSamples, samples },
      ),
    );
    rows.push(
      await measureProfile(
        'manifest_write',
        'persistence',
        async () => {
          await writeRunManifest(temp, 'perf-run', run.state, run.catalogHash);
        },
        { warmupSamples, samples },
      ),
    );
    rows.push(
      await measureProfile(
        'provider_day',
        'provider',
        async () => {
          const session = createSession(run);
          await runProviderDay(session, new ScriptedProvider([]), {
            model: 'performance-scripted',
          });
        },
        { warmupSamples, samples },
      ),
    );
  } finally {
    store.close();
    await rm(temp, { recursive: true, force: true });
  }
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    platform: `${process.platform}-${process.arch}`,
    nodeVersion: process.version,
    warmupSamples,
    timedSamples: samples,
    samples: rows,
  };
}

/** Committed local baseline tolerances for benchmark-shaped workloads. */
export const PERFORMANCE_BASELINE = {
  schemaVersion: 1,
  label: 'local-reference-v1',
  toleranceMultiplier: 3,
  expectedP95Ms: {
    scoring_full: 250,
    phase_commit: 500,
    archive_write: 2_000,
    archive_verify: 2_000,
    manifest_write: 1_000,
    provider_day: 120_000,
  },
} as const;

/** Compares a measured profile to the committed baseline using p95, not one sample. */
export function comparePerformanceProfile(
  profile: PerformanceProfile,
  baseline = PERFORMANCE_BASELINE,
): { readonly pass: boolean; readonly failures: readonly string[] } {
  const failures: string[] = [];
  for (const sample of profile.samples) {
    const expected =
      baseline.expectedP95Ms[
        sample.label as keyof typeof baseline.expectedP95Ms
      ];
    if (expected === undefined) continue;
    const limit = Math.ceil(expected * baseline.toleranceMultiplier);
    if (sample.p95Ms > limit) {
      failures.push(`${sample.label}: p95 ${sample.p95Ms}ms > ${limit}ms`);
    }
  }
  return { pass: failures.length === 0, failures };
}
