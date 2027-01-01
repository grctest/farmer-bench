/** Defines performance budgets and measurement helpers for benchmark runs. */
import { mkdtemp, rm } from 'node:fs/promises';
import { cpus, loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  type LoadedCatalogBundle,
  loadCatalogBundle,
} from '../catalog/loader.ts';
import { createRun, endPhase, snapshot, stateHash } from '../engine/facade.ts';
import { buildObservation } from '../engine/observe.ts';
import { SPATIAL_DEFAULTS } from '../engine/run-config.ts';
import { scoreFarmRun } from '../engine/scoring.ts';
import { gridTickEnabled } from '../engine/spatial/grid-tick.ts';
import { closeDayCell } from '../engine/spatial/kernels.ts';
import { LAYER_NAMES, QUALITY_CHANNELS } from '../engine/spatial/layers.ts';
import { checksumScalar, hashF32 } from '../engine/spatial/parallel/kernels.ts';
import {
  type NightCloseInput,
  nightCloseShardedInline,
  nightCloseSync,
  verifyNightCloseParity,
} from '../engine/spatial/parallel/pool.ts';
import { DEFAULT_SENSITIVITIES } from '../engine/spatial-nutrients-spray-health.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
} from '../persistence/archive.ts';
import { writeRunManifest } from '../persistence/run-manifest.ts';
import { openRunStore } from '../persistence/run-store.ts';
import { ScriptedProvider } from '../providers/scripted.ts';
import { runProviderDay } from '../providers/session.ts';
import { createSession, invokeTool } from '../runner/dispatcher.ts';

import {
  PERFORMANCE_BASELINE,
  PERFORMANCE_BUDGETS,
  PERFORMANCE_LABEL_ALIGNMENT,
  type PerformanceBudget,
  type PerformanceLabelAlignment,
  performanceLabelAlignmentProblems,
  REQUIRED_PROFILE_LABELS,
} from './performance-policy.ts';

export {
  PERFORMANCE_BASELINE,
  PERFORMANCE_BUDGETS,
  PERFORMANCE_LABEL_ALIGNMENT,
  type PerformanceBudget,
  type PerformanceLabelAlignment,
  performanceLabelAlignmentProblems,
  REQUIRED_PROFILE_LABELS,
};

// @lat: [[validity#Validity#Calibration and performance]]
// @lat: [[validity#Validity#Calibration and performance#Machine-readable acceptance blockers]]
/** Wall-clock budgets for hot paths; values are provisional guardrails. */

/** Structured budget check exchanged between performance callers. */
export interface BudgetCheck {
  readonly label: string;
  readonly elapsedMs: number;
  readonly maxMs: number;
  readonly pass: boolean;
  /** Carried from the budget so a profile reader sees the advisory status. */
  readonly provisional?: boolean;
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
    ...(budget.provisional === true ? { provisional: true } : {}),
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

/** Summarizes budget checks with an overall pass flag.
 *
 * Provisional budgets are disclosed as advisory: they are reported in
 * `advisoryFailures` but do not fail `pass`, because they are guardrails known
 * to exceed measured host timings rather than achieved bounds.
 */
export function summarizeBudgetChecks(checks: readonly BudgetCheck[]): {
  readonly pass: boolean;
  readonly failures: readonly string[];
  readonly advisoryFailures: readonly string[];
} {
  const failureText = (check: BudgetCheck): string =>
    `${check.label}: ${check.elapsedMs}ms > ${check.maxMs}ms`;
  const enforced = checks.filter((check) => check.provisional !== true);
  const advisory = checks.filter((check) => check.provisional === true);
  return {
    pass: enforced.every((check) => check.pass),
    failures: enforced.filter((check) => !check.pass).map(failureText),
    advisoryFailures: advisory.filter((check) => !check.pass).map(failureText),
  };
}

/** Structured performance suite result exchanged between performance callers. */
export interface PerformanceSuiteResult {
  readonly checks: readonly BudgetCheck[];
  readonly pass: boolean;
  readonly failures: readonly string[];
  /** Provisional budgets that exceeded their advisory guardrail. */
  readonly advisoryFailures: readonly string[];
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
    measureBudget('observation', () =>
      buildObservation(run.state, { catalog: run.catalog, seed: run.seed }),
    ).check,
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
  return {
    checks,
    pass: summary.pass,
    failures: summary.failures,
    advisoryFailures: summary.advisoryFailures,
  };
}

/** Published two-implementation verdict for the grid Night-close sample. */
export interface NightCloseParity {
  /**
   * Shard count of one entry, or the documented `0` sentinel on the aggregate
   * record that summarises the whole `NIGHT_CLOSE_PARITY_SHARD_COUNTS` suite.
   */
  readonly shardCount: number;
  readonly syncValue: number;
  readonly shardedValue: number;
  /** Exact-bit match; diagnostic only because float addition varies by shard. */
  readonly bitIdentical: boolean;
  /** Canonical 6dp checksum match; this is what decides `pass`. */
  readonly checksumIdentical: boolean;
  readonly syncChecksum: number;
  readonly shardedChecksum: number;
  readonly syncDigest: string;
  readonly shardedDigest: string;
  readonly workerCounts: {
    readonly sync: number;
    readonly sharded: number;
  };
  readonly pass: boolean;
}

// @lat: [[validity#Validity#Performance profile evidence]]
/** Shard counts exercised by the Night-close parity verdict. */
export const NIGHT_CLOSE_PARITY_SHARD_COUNTS = [1, 2, 4, 8] as const;

/** Largest shard count, used to time the worst-case multi-shard close. */
const maxParityShardCount =
  NIGHT_CLOSE_PARITY_SHARD_COUNTS[NIGHT_CLOSE_PARITY_SHARD_COUNTS.length - 1] ??
  8;

/** One benchmark-shaped workload sample with wall/CPU/heap evidence. */
export interface PerformanceSample {
  readonly label: string;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly maxMs: number;
  readonly minMs?: number;
  readonly stdevMs?: number;
  readonly samplesMs: readonly number[];
  readonly cpuUserMs: number;
  readonly cpuSystemMs: number;
  readonly heapDeltaBytes: number;
  readonly heapPeakBytes?: number;
  readonly category: 'engine' | 'persistence' | 'provider' | 'archive';
  readonly parity?: NightCloseParity;
  readonly parities?: readonly NightCloseParity[];
}

/** Resolved spatial configuration a profile was measured under. */
export interface PerformanceProfileSpatial {
  readonly cellM: number;
  readonly zonesEnabled: boolean;
  readonly gridEnabled: boolean;
}

/** Benchmark-shaped profile result: percentiles, CPU, heap, and machine metadata. */
export interface PerformanceProfile {
  readonly schemaVersion: 1;
  readonly generatedAt: string;
  readonly platform: string;
  readonly nodeVersion: string;
  readonly cpuModel?: string;
  readonly loadAvg1?: number;
  readonly warmupSamples: number;
  readonly timedSamples: number;
  readonly samples: readonly PerformanceSample[];
  /** Fixed seed the profile measured so two profiles are comparable. */
  readonly seed?: string;
  /** Catalog bundle hash the profile measured against. */
  readonly catalogHash?: string;
  /** Ruleset id the measured run resolved to. */
  readonly rulesetId?: string;
  /** Resolved spatial configuration (cell size and realism domain flags). */
  readonly spatial?: PerformanceProfileSpatial;
  /** True when the realism zones/grid domains were active for the profile. */
  readonly realismDomainsActive?: boolean;
  /** Inline ruleset-parity proof carried on the profile itself. */
  readonly rulesetParity?: RulesetParity;
  /** Measured p95 beside the committed baseline (before/after delta rows). */
  readonly baselineRows?: readonly PerformanceBaselineRow[];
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

/** Sample standard deviation; zero for fewer than two samples. */
function stdev(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const mean =
    values.reduce((total, value) => total + value, 0) / values.length;
  const variance =
    values.reduce((total, value) => total + (value - mean) ** 2, 0) /
    (values.length - 1);
  return Math.sqrt(variance);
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
  let heapPeak = heapBefore;
  for (let index = 0; index < count; index += 1) {
    const cpuBefore = process.cpuUsage();
    const started = performance.now();
    await fn();
    samplesMs.push(performance.now() - started);
    const cpu = process.cpuUsage(cpuBefore);
    cpuUserMs += cpu.user / 1000;
    cpuSystemMs += cpu.system / 1000;
    heapAfter = process.memoryUsage().heapUsed;
    heapPeak = Math.max(heapPeak, heapAfter);
  }
  return {
    label,
    ...(() => {
      const percentileValues = percentiles(samplesMs);
      return {
        p50Ms: percentileValues.p50,
        p95Ms: percentileValues.p95,
        maxMs: percentileValues.max,
        minMs: Math.ceil(sortedMin(samplesMs)),
        stdevMs: Math.ceil(stdev(samplesMs)),
      };
    })(),
    samplesMs,
    cpuUserMs: Math.ceil(cpuUserMs),
    cpuSystemMs: Math.ceil(cpuSystemMs),
    heapDeltaBytes: heapAfter - heapBefore,
    heapPeakBytes: heapPeak - heapBefore,
    category,
  };
}

/** Smallest sample, zero when empty; kept separate for readability. */
function sortedMin(values: readonly number[]): number {
  return values.length === 0 ? 0 : Math.min(...values);
}

/**
 * Realism-owned field keys removed by the ruleset-parity projection. Every
 * other field key is standard truth and is preserved.
 */
export const REALISM_OWNED_FIELD_KEYS = [
  'zones',
  'zoneSoils',
  'zoneHistories',
  'gridRef',
] as const;

/**
 * Realism-owned top-level `FarmState` keys removed by the projection. Every
 * other state key is standard truth and is preserved, so a new realism seam
 * must be classified here or the parity check will surface it as a diff.
 */
export const REALISM_OWNED_STATE_KEYS = ['gridQuality'] as const;

/**
 * Projects a state onto the standard farm truth: per-field realism data
 * (zones, per-zone soils/history, grid refs) and the closed grid-quality seam
 * are removed, leaving what a `standard` run would have carried. Every other
 * key - including `runConfig` labels - is preserved so a reported difference
 * names a real rules divergence rather than a label.
 */
export function standardParityProjection(state: FarmState): FarmState {
  const fields = state.fields.map((field) => {
    const copy: Record<string, unknown> = { ...field };
    for (const key of REALISM_OWNED_FIELD_KEYS) delete copy[key];
    return copy as unknown as FarmState['fields'][number];
  });
  const rest: Record<string, unknown> = { ...state };
  for (const key of REALISM_OWNED_STATE_KEYS) delete rest[key];
  return { ...rest, fields } as unknown as FarmState;
}

/** Committed ruleset-parity verdict: realism truth present versus absent. */
export interface RulesetParity {
  readonly seed: string;
  readonly ticks: number;
  readonly realismDomainsActive: boolean;
  readonly openingNavCents: number;
  readonly standardOpeningNavCents: number;
  readonly openingHash: string;
  readonly standardOpeningHash: string;
  readonly openingHashIdentical: boolean;
  readonly realismFinalNavCents: number;
  readonly standardFinalNavCents: number;
  readonly realismHash: string;
  readonly standardHash: string;
  readonly controlHash: string;
  readonly hashIdentical: boolean;
  readonly navIdentical: boolean;
  readonly pass: boolean;
}

/**
 * Default parity window: four full days (morning, afternoon, evening, night).
 * A one-day window let a later-day realism leak pass; four days keeps the
 * check bounded while exercising multiple crop calendars.
 */
export const RULESET_PARITY_DEFAULT_TICKS = 16;

/**
 * Runs one fixed-seed farm twice from the same opening - once with realism
 * truth (zones + grid) and once with that truth projected away - then compares
 * the projected canonical hash and the opening/final NAV over a bounded tick
 * window. The check fails when realism changes the standard farm truth and
 * refuses to pass vacuously when no realism domain is active.
 */
export async function checkRulesetParity(
  options: {
    readonly seed?: string;
    readonly ticks?: number;
    readonly catalog?: LoadedCatalogBundle;
  } = {},
): Promise<RulesetParity> {
  const ticks = options.ticks ?? RULESET_PARITY_DEFAULT_TICKS;
  if (!Number.isSafeInteger(ticks) || ticks < 0) {
    throw new RangeError('ruleset parity ticks must be a non-negative integer');
  }
  const seed = options.seed ?? 'ruleset-parity';
  const realismOpening = await createRun({
    seed,
    ...(options.catalog === undefined ? {} : { catalog: options.catalog }),
  });
  let realismRun = realismOpening;
  let standardRun = {
    ...realismOpening,
    state: standardParityProjection(realismOpening.state),
  };
  const openingNavCents = snapshot(realismOpening).navCents;
  const standardOpeningNavCents = snapshot(standardRun).navCents;
  // The opening comparison holds the projected realism opening against the
  // control opening: both must be the same standard farm truth.
  const openingHash = stateHash(standardParityProjection(realismOpening.state));
  const standardOpeningHash = snapshot(standardRun).stateHash;
  for (let index = 0; index < ticks; index += 1) {
    realismRun = endPhase(realismRun);
    standardRun = endPhase(standardRun);
  }
  const realismFinalNavCents = snapshot(realismRun).navCents;
  const standardFinalNavCents = snapshot(standardRun).navCents;
  const realismHash = stateHash(realismRun.state);
  const standardHash = stateHash(standardParityProjection(realismRun.state));
  const controlHash = stateHash(standardRun.state);
  const realismDomainsActive = gridTickEnabled(realismOpening.state);
  const openingHashIdentical = openingHash === standardOpeningHash;
  const hashIdentical = standardHash === controlHash;
  const navIdentical =
    openingNavCents === standardOpeningNavCents &&
    realismFinalNavCents === standardFinalNavCents;
  return {
    seed,
    ticks,
    realismDomainsActive,
    openingNavCents,
    standardOpeningNavCents,
    openingHash,
    standardOpeningHash,
    openingHashIdentical,
    realismFinalNavCents,
    standardFinalNavCents,
    realismHash,
    standardHash,
    controlHash,
    hashIdentical,
    navIdentical,
    pass:
      realismDomainsActive &&
      openingHashIdentical &&
      hashIdentical &&
      navIdentical,
  };
}

/** Committed standard-flag-neutrality verdict: explicit flags are a no-op. */
export interface StandardFlagNeutrality {
  readonly seed: string;
  readonly ticks: number;
  readonly realismDomainsActive: boolean;
  readonly openingHash: string;
  readonly explicitOpeningHash: string;
  readonly finalHash: string;
  readonly explicitFinalHash: string;
  readonly explicitFlagsHash: string;
  readonly configIdentical: boolean;
  readonly hashIdentical: boolean;
  readonly flagsHashIdentical: boolean;
  readonly pass: boolean;
}

/**
 * Runs one fixed-seed farm three times - implicit defaults, an explicit
 * override equal to `SPATIAL_DEFAULTS`, and an override trying to disable the
 * grid/zones flags - then compares the resolved spatial config and canonical
 * `stateHash` values at opening and after the bounded tick window. Equal
 * hashes with live grid domains are the guarantee; a divergent hash, config,
 * or an inactive grid domain fails the check.
 */
export async function checkStandardFlagNeutrality(
  options: {
    readonly seed?: string;
    readonly ticks?: number;
    readonly catalog?: LoadedCatalogBundle;
  } = {},
): Promise<StandardFlagNeutrality> {
  const ticks = options.ticks ?? 4;
  if (!Number.isSafeInteger(ticks) || ticks < 0) {
    throw new RangeError(
      'standard flag neutrality ticks must be a non-negative integer',
    );
  }
  const seed = options.seed ?? 'standard-flag-neutrality';
  const catalogOption =
    options.catalog === undefined ? {} : { catalog: options.catalog };
  const base = await createRun({ seed, ...catalogOption });
  const explicit = await createRun({
    seed,
    spatial: SPATIAL_DEFAULTS,
    ...catalogOption,
  });
  const flags = await createRun({
    seed,
    spatial: { ...SPATIAL_DEFAULTS, zonesEnabled: false, gridEnabled: false },
    ...catalogOption,
  });
  let baseRun = base;
  let explicitRun = explicit;
  let flagsRun = flags;
  for (let index = 0; index < ticks; index += 1) {
    baseRun = endPhase(baseRun);
    explicitRun = endPhase(explicitRun);
    flagsRun = endPhase(flagsRun);
  }
  const openingHash = snapshot(base).stateHash;
  const explicitOpeningHash = snapshot(explicit).stateHash;
  const finalHash = snapshot(baseRun).stateHash;
  const explicitFinalHash = snapshot(explicitRun).stateHash;
  const explicitFlagsHash = snapshot(flagsRun).stateHash;
  const configIdentical =
    JSON.stringify(base.state.runConfig?.spatial) ===
    JSON.stringify(explicit.state.runConfig?.spatial);
  const flagsConfigPinned =
    JSON.stringify(flags.state.runConfig?.spatial) ===
    JSON.stringify(SPATIAL_DEFAULTS);
  const hashIdentical =
    openingHash === explicitOpeningHash && finalHash === explicitFinalHash;
  const flagsHashIdentical =
    openingHash === snapshot(flags).stateHash &&
    finalHash === explicitFlagsHash;
  return {
    seed,
    ticks,
    realismDomainsActive: gridTickEnabled(base.state),
    openingHash,
    explicitOpeningHash,
    finalHash,
    explicitFinalHash,
    explicitFlagsHash,
    configIdentical: configIdentical && flagsConfigPinned,
    hashIdentical,
    flagsHashIdentical,
    pass:
      gridTickEnabled(base.state) &&
      configIdentical &&
      flagsConfigPinned &&
      hashIdentical &&
      flagsHashIdentical,
  };
}

/**
 * Deterministic synthetic grid input shared by sync/sharded parity checks.
 * The raster is interleaved across 18 layers (matching `LAYER_NAMES`), with
 * varied non-associative values so the check exercises the multi-layer stride
 * and float-association boundary instead of an associative-exact constant.
 */
function syntheticNightCloseInput(cells = 1_024, layers = 18): NightCloseInput {
  const raster = new Float32Array(cells * layers);
  for (let index = 0; index < raster.length; index += 1) {
    raster[index] = (Math.imul(index + 1, 2654435761) >>> 0) / 4294967296;
  }
  const herd = Float64Array.from(
    { length: 128 },
    (_value, index) => 300 + (index % 50),
  );
  return {
    rasters: [raster],
    layers,
    herd,
    cellsPerField: cells,
    fieldIds: ['field-0'],
    herdId: 'herd-0',
  };
}

/** Live seed-1 field geometry: 200 x 809 one-metre cells (161,800 cells). */
export const LIVE_GRID_NIGHT_CLOSE_WIDTH_CELLS = 200;
/** Live seed-1 field geometry: 200 x 809 one-metre cells (161,800 cells). */
export const LIVE_GRID_NIGHT_CLOSE_HEIGHT_CELLS = 809;
/** Total one-metre cells in the live seed-1 field. */
export const LIVE_GRID_NIGHT_CLOSE_CELLS =
  LIVE_GRID_NIGHT_CLOSE_WIDTH_CELLS * LIVE_GRID_NIGHT_CLOSE_HEIGHT_CELLS;

/**
 * Builds a real-geometry grid fixture (live cell count and the interleaved
 * `LAYER_NAMES` layers) and returns a closure that closes every cell through
 * the same `closeDayCell` routine the Night phase uses. One call models one
 * live-scale Night close, so the profile measures the real 1 m grid instead
 * of a 1,024-cell synthetic raster.
 */
export function liveGridNightCloseCellClose(
  cells: number = LIVE_GRID_NIGHT_CLOSE_CELLS,
  layers: number = LAYER_NAMES.length,
): () => number {
  const raster = new Float32Array(cells * layers);
  for (let index = 0; index < raster.length; index += 1) {
    raster[index] = (Math.imul(index + 1, 2654435761) >>> 0) / 4294967296;
  }
  const running: Record<string, number> = {
    water: 0,
    nutrient: 0,
    thermal: 0,
    pest: 0,
    physical: 0,
    management: 0,
  };
  const weight: Record<string, number> = {
    plain: 0,
    thermal: 0,
    thermalCount: 0,
  };
  const qualityBase = Math.max(0, layers - QUALITY_CHANNELS.length);
  return () => {
    let checksum = 0;
    for (let cellIndex = 0; cellIndex < cells; cellIndex += 1) {
      const base = cellIndex * layers;
      for (
        let channelIndex = 0;
        channelIndex < QUALITY_CHANNELS.length;
        channelIndex += 1
      ) {
        const channel = QUALITY_CHANNELS[channelIndex];
        if (channel === undefined) continue;
        running[channel] = raster[base + qualityBase + channelIndex] ?? 0;
      }
      const weightValue = raster[base] ?? 0;
      weight['plain'] = 1 + weightValue;
      weight['thermal'] = weightValue;
      weight['thermalCount'] = 1;
      checksum += closeDayCell(running, weight, DEFAULT_SENSITIVITIES);
    }
    return checksum;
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
  const liveField = run.state.fields.find(
    (field) => field.gridRef !== undefined,
  );
  const liveGridCells =
    liveField?.gridRef === undefined
      ? LIVE_GRID_NIGHT_CLOSE_CELLS
      : liveField.gridRef.widthCells * liveField.gridRef.heightCells;
  const closeLiveGridCell = liveGridNightCloseCellClose(liveGridCells);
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
    run.catalog,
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
    const nightCloseInput = syntheticNightCloseInput();
    const syncClose = nightCloseSync(nightCloseInput);
    const syncDigest = hashF32([syncClose.value]);
    const parities: NightCloseParity[] = NIGHT_CLOSE_PARITY_SHARD_COUNTS.map(
      (shardCount) => {
        const shardedClose = nightCloseShardedInline({
          ...nightCloseInput,
          shardCount,
        });
        const verified = verifyNightCloseParity({
          ...nightCloseInput,
          shardCount,
        });
        return {
          shardCount,
          syncValue: syncClose.value,
          shardedValue: shardedClose.value,
          bitIdentical: Object.is(syncClose.value, shardedClose.value),
          checksumIdentical: verified.identical,
          syncChecksum: verified.syncChecksum,
          shardedChecksum: verified.shardedChecksum,
          syncDigest,
          shardedDigest: hashF32([shardedClose.value]),
          workerCounts: {
            sync: syncClose.workers,
            sharded: shardedClose.workers,
          },
          pass: verified.identical,
        };
      },
    );
    const worst = parities[parities.length - 1];
    if (worst === undefined) throw new Error('no Night-close parity counts');
    const parity: NightCloseParity = {
      ...worst,
      // Aggregate record: 0 is the sentinel for "all required shard counts",
      // so it cannot be mistaken for one shard entry.
      shardCount: 0,
      bitIdentical: parities.every((entry) => entry.bitIdentical),
      checksumIdentical: parities.every((entry) => entry.checksumIdentical),
      pass: parities.every((entry) => entry.pass),
    };
    const gridSample = await measureProfile(
      'grid_night_close',
      'engine',
      () => {
        nightCloseShardedInline({
          ...nightCloseInput,
          shardCount: maxParityShardCount,
        });
      },
      { warmupSamples, samples },
    );
    rows.push({ ...gridSample, parity, parities });
    // Live 1 m grid Night close: the real geometry (200 x 809 cells, 18
    // layers) closed through the same `closeDayCell` path the Night phase
    // uses. The synthetic `grid_night_close` sample above stays as the
    // parity fixture only.
    rows.push(
      await measureProfile(
        'grid_live_night_close',
        'engine',
        () => {
          closeLiveGridCell();
        },
        { warmupSamples, samples },
      ),
    );
    // Prepare one fresh store per timed call OUTSIDE the timing window: the
    // sample must measure commit cost, not store creation or WAL growth.
    const commitStores: {
      readonly dir: string;
      readonly store: ReturnType<typeof openRunStore>;
    }[] = [];
    const prepareCommitStore = async () => {
      const commitDir = await mkdtemp(join(tmpdir(), 'farmbench-perf-commit-'));
      const commitStore = openRunStore(join(commitDir, 'run.sqlite'));
      commitStore.createRun(
        {
          runId: 'perf-commit',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
        run.catalog,
      );
      commitStores.push({ dir: commitDir, store: commitStore });
    };
    try {
      // measureProfile calls `fn` exactly warmups + samples times.
      for (let index = 0; index < warmupSamples + samples; index += 1) {
        await prepareCommitStore();
      }
      let commitIndex = 0;
      rows.push(
        await measureProfile(
          'phase_commit',
          'persistence',
          () => {
            const prepared = commitStores[commitIndex];
            commitIndex += 1;
            if (prepared === undefined) {
              throw new Error('phase_commit sample store pool exhausted');
            }
            tick += 1;
            prepared.store.commitPhase(
              'perf-commit',
              1,
              'morning',
              tick,
              { tick },
              { ...run.state, clock: { ...run.state.clock, ticks: tick } },
              undefined,
              undefined,
              run.catalog,
            );
          },
          { warmupSamples, samples },
        ),
      );
    } finally {
      for (const prepared of commitStores) {
        prepared.store.close();
        await rm(prepared.dir, { recursive: true, force: true });
      }
    }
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
  const rulesetParity = await checkRulesetParity({ seed: '1' });
  const profile: PerformanceProfile = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    platform: `${process.platform}-${process.arch}`,
    nodeVersion: process.version,
    cpuModel: cpus()[0]?.model ?? 'unknown',
    loadAvg1: Math.round((loadavg()[0] ?? 0) * 100) / 100,
    warmupSamples,
    timedSamples: samples,
    samples: rows,
    seed: run.seed,
    catalogHash: run.catalogHash,
    rulesetId: run.state.runConfig?.rulesetId ?? 'realism_v1',
    spatial: {
      cellM: liveField?.gridRef?.cellM ?? SPATIAL_DEFAULTS.cellM,
      zonesEnabled: run.state.fields.some((field) => field.zones !== undefined),
      gridEnabled: gridTickEnabled(run.state),
    },
    realismDomainsActive: gridTickEnabled(run.state),
    rulesetParity,
  };
  return {
    ...profile,
    baselineRows: performanceBaselineRows(profile),
  };
}

/** Committed local baseline tolerances for benchmark-shaped workloads. */

type PerformanceProfileBaseline = {
  readonly toleranceMultiplier: number;
  readonly expectedP95Ms: Readonly<Record<string, number>>;
};

/** Every required label must be measured exactly once and carry a baseline. */
function requiredProfileFailures(
  profile: PerformanceProfile,
  baseline: PerformanceProfileBaseline,
): string[] {
  const failures: string[] = [];
  for (const label of REQUIRED_PROFILE_LABELS) {
    const count = profile.samples.filter(
      (sample) => sample.label === label,
    ).length;
    if (count === 0) {
      failures.push(`${label}: required sample missing`);
    } else if (count > 1) {
      failures.push(`${label}: required sample appears ${count} times`);
    }
    if (baseline.expectedP95Ms[label] === undefined) {
      failures.push(`${label}: missing from baseline expectedP95Ms`);
    }
  }
  return failures;
}

/**
 * Recomputes Night-close parity verdicts from observed values and digests.
 * Caller-supplied `pass`/`bitIdentical` flags are never authoritative: a profile
 * with no parity records or a different shard set cannot approve a release.
 */
function parityFailuresForSample(
  sample: PerformanceProfile['samples'][number],
): string[] {
  const failures: string[] = [];
  const isGridParitySample = sample.label === 'grid_night_close';
  // The grid label must carry the full per-shard `parities` array: the
  // aggregate `parity` record (shardCount 0 sentinel) is a summary only and
  // cannot stand in for the required shard-count set.
  const parityEntries = isGridParitySample
    ? (sample.parities ?? [])
    : (sample.parities ?? (sample.parity === undefined ? [] : [sample.parity]));
  if (isGridParitySample) {
    if (parityEntries.length === 0) {
      failures.push(`${sample.label}: parity records are missing`);
    }
    const actual = parityEntries
      .map((parity) => parity.shardCount)
      .sort((left, right) => left - right)
      .join(',');
    const expected = [...NIGHT_CLOSE_PARITY_SHARD_COUNTS]
      .sort((left, right) => left - right)
      .join(',');
    if (parityEntries.length > 0 && actual !== expected) {
      failures.push(
        `${sample.label}: parity shard counts ${actual} != ${expected}`,
      );
    }
  }
  for (const parity of parityEntries) {
    const bitIdentical = Object.is(parity.syncValue, parity.shardedValue);
    const syncChecksum = checksumScalar(parity.syncValue);
    const shardedChecksum = checksumScalar(parity.shardedValue);
    const checksumIdentical = syncChecksum === shardedChecksum;
    const digestsPresent =
      parity.syncDigest.length > 0 && parity.shardedDigest.length > 0;
    const checksumsConsistent =
      parity.syncChecksum === syncChecksum &&
      parity.shardedChecksum === shardedChecksum;
    // Canonical 6dp checksum identity decides parity; exact bits and digest
    // equality are diagnostics because float association differs by shard.
    const derivedPass = checksumIdentical && digestsPresent;
    if (
      !derivedPass ||
      parity.pass !== derivedPass ||
      parity.bitIdentical !== bitIdentical ||
      parity.checksumIdentical !== checksumIdentical ||
      !checksumsConsistent
    ) {
      failures.push(
        `${sample.label}: parity mismatch at ${parity.shardCount} shard(s) (sync ${parity.syncValue} vs sharded ${parity.shardedValue}, checksums ${parity.syncChecksum}/${parity.shardedChecksum}, digests ${parity.syncDigest}/${parity.shardedDigest})`,
      );
    }
  }
  return failures;
}

/**
 * Profile identity and ruleset-parity checks. A profile that does not name
 * the seed/catalog/ruleset/spatial configuration it measured, or that does not
 * carry a passing ruleset-parity verdict, cannot approve a release.
 */
function profileIdentityFailures(profile: PerformanceProfile): string[] {
  const failures: string[] = [];
  if (profile.seed === undefined) {
    failures.push('profile identity: seed missing');
  }
  if (profile.catalogHash === undefined) {
    failures.push('profile identity: catalogHash missing');
  }
  if (profile.rulesetId === undefined) {
    failures.push('profile identity: rulesetId missing');
  }
  if (profile.spatial === undefined) {
    failures.push('profile identity: spatial config missing');
  }
  if (profile.realismDomainsActive !== true) {
    failures.push('profile identity: realism domains are not active');
  }
  if (profile.rulesetParity === undefined) {
    failures.push('rulesetParity: missing from profile');
  } else if (!profile.rulesetParity.pass) {
    failures.push(
      `rulesetParity: realism hash ${profile.rulesetParity.realismHash} vs standard ${profile.rulesetParity.standardHash} (hashIdentical=${profile.rulesetParity.hashIdentical}, navIdentical=${profile.rulesetParity.navIdentical})`,
    );
  }
  return failures;
}

/** Compares a measured profile to the committed baseline using p95, not one sample. */
export function comparePerformanceProfile(
  profile: PerformanceProfile,
  baseline = PERFORMANCE_BASELINE,
): { readonly pass: boolean; readonly failures: readonly string[] } {
  const failures: string[] = [
    ...requiredProfileFailures(profile, baseline),
    ...profileIdentityFailures(profile),
  ];
  for (const sample of profile.samples) {
    failures.push(...parityFailuresForSample(sample));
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

export function comparePerformanceProfileStrict(
  profile: PerformanceProfile,
  baseline: PerformanceProfileBaseline = PERFORMANCE_BASELINE,
): { readonly pass: boolean; readonly failures: readonly string[] } {
  const failures: string[] = [
    ...requiredProfileFailures(profile, baseline),
    ...profileIdentityFailures(profile),
  ];
  for (const sample of profile.samples) {
    failures.push(...parityFailuresForSample(sample));
    const expected = baseline.expectedP95Ms[sample.label];
    if (expected === undefined) {
      failures.push(`${sample.label}: missing from baseline expectedP95Ms`);
      continue;
    }
    const limit = Math.ceil(expected * baseline.toleranceMultiplier);
    if (sample.p95Ms > limit) {
      failures.push(`${sample.label}: p95 ${sample.p95Ms}ms > ${limit}ms`);
    }
  }
  return { pass: failures.length === 0, failures };
}

/** One label's measured percentiles beside its committed p95 baseline. */
export interface PerformanceBaselineRow {
  readonly label: string;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly baselineP95Ms: number | null;
  readonly limitMs: number | null;
  readonly deltaMs: number | null;
  readonly unit: 'ms';
  readonly state: 'within' | 'exceeded' | 'no-baseline';
}

/** Builds the per-label baseline rows the profile gate prints. */
export function performanceBaselineRows(
  profile: Pick<PerformanceProfile, 'samples'>,
  baseline: PerformanceProfileBaseline = PERFORMANCE_BASELINE,
): readonly PerformanceBaselineRow[] {
  return profile.samples.map((sample) => {
    const expected = baseline.expectedP95Ms[sample.label];
    if (expected === undefined) {
      return {
        label: sample.label,
        p50Ms: sample.p50Ms,
        p95Ms: sample.p95Ms,
        baselineP95Ms: null,
        limitMs: null,
        deltaMs: null,
        unit: 'ms' as const,
        state: 'no-baseline' as const,
      };
    }
    const limitMs = Math.ceil(expected * baseline.toleranceMultiplier);
    return {
      label: sample.label,
      p50Ms: sample.p50Ms,
      p95Ms: sample.p95Ms,
      baselineP95Ms: expected,
      limitMs,
      deltaMs: sample.p95Ms - expected,
      unit: 'ms' as const,
      state:
        sample.p95Ms > limitMs ? ('exceeded' as const) : ('within' as const),
    };
  });
}

export interface PerformanceProfileGateOptions {
  readonly strict?: boolean;
}

export interface PerformanceProfileGateResult {
  readonly pass: boolean;
  readonly failures: readonly string[];
  readonly strict: boolean;
  /** Ruleset-parity proof carried by the profile, when present. */
  readonly rulesetParity?: RulesetParity;
}

export function performanceProfileGate(
  profile: PerformanceProfile,
  options: PerformanceProfileGateOptions = {},
): PerformanceProfileGateResult {
  const strict = options.strict === true;
  const verdict = strict
    ? comparePerformanceProfileStrict(profile)
    : comparePerformanceProfile(profile);
  return {
    ...verdict,
    strict,
    ...(profile.rulesetParity === undefined
      ? {}
      : { rulesetParity: profile.rulesetParity }),
  };
}
