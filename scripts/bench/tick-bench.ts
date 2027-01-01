/**
 * PRE perf harness: synthetic realism_v1 kernels (single mode).
 *
 * - realism_v1 (synthetic): procedural SoA stubs — 2 fields x 162k cells
 *   (Float32Array, seeded via reserved `grid.*` streams) + 1,500-head herd
 *   (Float64Array, `herd.individual` draws). No engine behavior; measures
 *   the kernel budget Agents B/F/H must fit inside.
 *
 * Usage: bun scripts/bench/tick-bench.ts [--ticks 40] [--seed 1] [--json out.json] [--budget] [--realism-1m] [--year]
 *
 * --year (alias --full-year): runs one real 1,460-tick (365-day) crop year
 * through `createRun`+`endPhase` in the single mode (1 m grid, zones on,
 * individual livestock), reports tick + Night-close p50/p95, and writes
 * `realism/bench/bench.json` (override with --json). The check-budgets gate
 * compares both p95s against the committed baseline by a bounded multiplier.
 *
 * --budget (Phase 2 §H/H2, RFC 0002 shape): exit 1 when the synthetic
 * realism p95 exceeds 500ms.
 * Without the flag the script only reports (PRE-frozen default unchanged).
 */
import { TICKS_PER_CROP_YEAR } from '../../src/farmbench/core/calendar.ts';
import { uniform } from '../../src/farmbench/core/rng.ts';
import { createCompetitorSystem } from '../../src/farmbench/engine/competitor-arena.ts';
import {
  createRun,
  endPhase,
  type FarmRun,
  snapshot,
} from '../../src/farmbench/engine/facade.ts';
import {
  gridLiveChecksum,
  gridTickEnabled,
  resetGridTickStore,
} from '../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  globalRollupCache,
  rollupCacheStats,
} from '../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
  type StandardSystemOptions,
  standardSystemNames,
} from '../../src/farmbench/engine/systems.ts';
import type {
  TickSystem,
  TickSystemName,
} from '../../src/farmbench/engine/tick.ts';

const CELLS_PER_FIELD = 162_000;
const FIELDS = 2;
const LAYERS = 3;
const HERD = 1_500;
/** Published p95 regression tolerance; keep in sync with check-budgets.ts. */
const P95_REGRESSION_MULTIPLIER = 1.25;

/** Parse arg. */
function parseArg(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  const value = process.argv[index + 1];
  if (value === undefined || value.startsWith('--')) {
    throw new Error(`${name} requires a value`);
  }
  return value;
}

/**
 * Percentile with linear interpolation between order statistics. Purpose: the
 * nearest-rank form collapsed p95 onto the maximum for fewer than 20 samples,
 * so one noisy sample decided a budget; interpolation keeps the exact value at
 * an integral rank (the 1,460-tick full-year tick p95) and only softens the
 * small-sample tail.
 */
function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const position = Math.min(
    sorted.length - 1,
    Math.max(0, (p / 100) * (sorted.length - 1)),
  );
  const lower = Math.floor(position);
  const upper = Math.min(sorted.length - 1, lower + 1);
  const fraction = position - lower;
  const lowValue = sorted[lower] ?? 0;
  const highValue = sorted[upper] ?? lowValue;
  return lowValue + (highValue - lowValue) * fraction;
}

/** Stats. */
function stats(samples: number[]): {
  readonly n: number;
  readonly p50: number;
  readonly p95: number;
  readonly mean: number;
  readonly max: number;
} {
  const sorted = [...samples].sort(
    (lowerSample, higherSample) => lowerSample - higherSample,
  );
  const mean =
    samples.reduce((runningTotal, sample) => runningTotal + sample, 0) /
    Math.max(1, samples.length);
  return {
    n: samples.length,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    mean,
    max: sorted[sorted.length - 1] ?? 0,
  };
}

/** Builds deterministic stub rasters procedurally (no in-repo binary). */
function buildRasters(seedKey: string): Float32Array[] {
  const rasters: Float32Array[] = [];
  for (let fieldIndex = 0; fieldIndex < FIELDS; fieldIndex += 1) {
    const raster = new Float32Array(CELLS_PER_FIELD * LAYERS);
    for (let cellIndex = 0; cellIndex < raster.length; cellIndex += 1) {
      // Addressed draws only (field, chunk, cell) — never iteration-consumed.
      const chunk = Math.floor(cellIndex / (64 * 64)) % 256;
      const draw = uniform(
        seedKey,
        cellIndex % 2 === 0 ? 'grid.soil' : 'grid.weather_noise',
        1,
        `bench|field-${fieldIndex}|chunk-${chunk}`,
        cellIndex % 10_000,
      );
      raster[cellIndex] = draw;
    }
    rasters.push(raster);
  }
  return rasters;
}

/** Build herd. */
function buildHerd(seedKey: string): Float64Array {
  const weights = new Float64Array(HERD);
  for (let cellIndex = 0; cellIndex < HERD; cellIndex += 1) {
    const draw = uniform(
      seedKey,
      'herd.individual',
      1,
      `bench|herd-0|head-${cellIndex}`,
      0,
    );
    weights[cellIndex] = 50 + draw * 600;
  }
  return weights;
}

/** One synthetic Night-close: weighted cell sum + herd mean (SoA, no alloc). */
function syntheticTick(
  rasterLayers: Float32Array[],
  herdWeights: Float64Array,
): number {
  let acc = 0;
  for (const raster of rasterLayers) {
    // Stride by layer to mimic multi-layer close.
    for (let cellIndex = 0; cellIndex < raster.length; cellIndex += 3) {
      acc +=
        (raster[cellIndex] ?? 0) * 0.5 +
        (raster[cellIndex + 1] ?? 0) * 0.3 +
        (raster[cellIndex + 2] ?? 0) * 0.2;
    }
  }
  let herdSum = 0;
  for (let headIndex = 0; headIndex < herdWeights.length; headIndex += 1) {
    herdSum += herdWeights[headIndex] ?? 0;
  }
  return acc / (CELLS_PER_FIELD * FIELDS) + herdSum / herdWeights.length / 1000;
}

async function benchmarkRealismOneDay(seedKey: string): Promise<{
  readonly ticks: number;
  readonly totalMs: number;
  readonly perTickMs: readonly number[];
  readonly gridEnabled: boolean;
  readonly cellM: number | null;
  readonly cells: number | null;
  readonly finalStateHash: string;
}> {
  resetGridTickStore();
  try {
    const realism = await createRun({
      seed: seedKey,
      spatial: { cellM: 1 },
    });
    let current = realism;
    const perTickMs: number[] = [];
    for (let tickIndex = 0; tickIndex < 4; tickIndex += 1) {
      const start = performance.now();
      current = endPhase(current);
      perTickMs.push(performance.now() - start);
    }
    const field = current.state.fields[0];
    const cellM = field?.gridRef?.cellM ?? null;
    return {
      ticks: 4,
      totalMs: perTickMs.reduce((sum, sample) => sum + sample, 0),
      perTickMs,
      gridEnabled: gridTickEnabled(current.state),
      cellM,
      cells:
        cellM === null || field === undefined
          ? null
          : Math.round((field.widthM * field.lengthM) / (cellM * cellM)),
      finalStateHash: snapshot(current).stateHash,
    };
  } finally {
    resetGridTickStore();
  }
}

/** Keeps per-head ages integral for the upstream integer-age invariant. */
function normalizeIndividualAges(state: FarmState): FarmState {
  let changed = false;
  const livestock = state.livestock.map((herdState) => {
    if (herdState.individuals === undefined) return herdState;
    const individuals = herdState.individuals.map((animal) => {
      if (
        animal.ageDays === undefined ||
        Number.isSafeInteger(animal.ageDays)
      ) {
        return animal;
      }
      changed = true;
      return { ...animal, ageDays: Math.round(animal.ageDays) };
    });
    return { ...herdState, individuals };
  });
  return changed ? { ...state, livestock } : state;
}

/** Standard system set with the per-head age guard applied after livestock. */
function benchmarkSystems(run: FarmRun): {
  readonly systems: readonly TickSystem[];
  readonly expected: readonly TickSystemName[];
} {
  const options: StandardSystemOptions = {
    ...catalogSystemOptions(run.catalog, 'realism_v1', run.state.runConfig),
    animals: run.catalog.animals,
    apiary: run.catalog.apiary,
    crops: run.catalog.crops,
    events: run.catalog.events,
    grainHandling: run.catalog.grainHandling,
    ...(run.catalog.competitors === undefined
      ? {}
      : { competitors: createCompetitorSystem(run.catalog.competitors) }),
  };
  const systems = [...createStandardSystems(options)];
  const expected = standardSystemNames(options);
  const livestockIndex = systems.findIndex(
    (system) => system.name === 'livestock',
  );
  const livestockSystem = systems[livestockIndex];
  if (livestockIndex >= 0 && livestockSystem !== undefined) {
    systems[livestockIndex] = {
      ...livestockSystem,
      run: (state, context) =>
        normalizeIndividualAges(livestockSystem.run(state, context)),
    };
  }
  return { systems, expected };
}

/** Runs one real 1,460-tick crop year in the frozen single realism mode. */
async function benchmarkFullYear(seedKey: string) {
  resetGridTickStore();
  try {
    const run = await createRun({
      seed: seedKey,
      spatial: { cellM: 1, zonesEnabled: true, gridEnabled: true },
      livestockDetail: 'individual',
    });
    const { systems, expected } = benchmarkSystems(run);
    let current = run;
    const tickMs: number[] = [];
    const nightCloseMs: number[] = [];
    const totalStart = performance.now();
    for (let tickIndex = 0; tickIndex < TICKS_PER_CROP_YEAR; tickIndex += 1) {
      const start = performance.now();
      current = endPhase(current, systems, expected, { validate: false });
      const elapsed = performance.now() - start;
      tickMs.push(elapsed);
      if ((tickIndex + 1) % 4 === 0) nightCloseMs.push(elapsed);
    }
    const totalMs = performance.now() - totalStart;
    const field = current.state.fields[0];
    const cellM = field?.gridRef?.cellM ?? null;
    return {
      seed: seedKey,
      ticks: TICKS_PER_CROP_YEAR,
      singleMode: {
        cellM: 1,
        zonesEnabled: true,
        gridEnabled: true,
        livestockDetail: 'individual',
      },
      totalMs: Number(totalMs.toFixed(2)),
      tick: { ...stats(tickMs), unit: 'ms/tick' },
      gridNightClose: { ...stats(nightCloseMs), unit: 'ms/night-close' },
      gridEnabled: gridTickEnabled(current.state),
      cellM,
      cells:
        cellM === null || field === undefined
          ? null
          : Math.round((field.widthM * field.lengthM) / (cellM * cellM)),
      finalStateHash: snapshot(current).stateHash,
      gridLiveChecksum: gridLiveChecksum(),
      rollupCache: rollupCacheStats(globalRollupCache),
      note: 'gridNightClose is the wall time of each Night-phase endPhase tick; the grid Night close is the dominant Night-phase work in the single mode.',
    };
  } finally {
    resetGridTickStore();
  }
}

const ticks = Number(parseArg('--ticks', '40'));
const seed = parseArg('--seed', '1');
const jsonPath = process.argv.includes('--json')
  ? parseArg('--json', 'realism/bench/bench.json')
  : null;
const gate = process.argv.includes('--budget');
const fullYearMode =
  process.argv.includes('--year') || process.argv.includes('--full-year');

if (!Number.isSafeInteger(ticks) || ticks < 1 || ticks > 1460) {
  throw new Error('--ticks must be an integer in 1..1460');
}

if (fullYearMode) {
  const fullYear = await benchmarkFullYear(seed);
  const result = {
    kind: 'tick-bench',
    mode: 'full-year',
    seed,
    ticks: TICKS_PER_CROP_YEAR,
    budgets: {
      p95RegressionMultiplier: P95_REGRESSION_MULTIPLIER,
      tickP95Ms: `<= baseline x${P95_REGRESSION_MULTIPLIER}`,
      gridNightCloseP95Ms: `<= baseline x${P95_REGRESSION_MULTIPLIER}`,
    },
    fullYear,
  };
  const outputPath = jsonPath ?? 'realism/bench/bench.json';
  console.log(
    `realism_v1 full year (${TICKS_PER_CROP_YEAR} ticks, 1m grid + zones + individual): total=${fullYear.totalMs.toFixed(1)}ms tick p50=${fullYear.tick.p50.toFixed(3)}ms p95=${fullYear.tick.p95.toFixed(3)}ms grid night-close p50=${fullYear.gridNightClose.p50.toFixed(3)}ms p95=${fullYear.gridNightClose.p95.toFixed(3)}ms nightCloses=${fullYear.gridNightClose.n} hash=${fullYear.finalStateHash.slice(0, 12)}`,
  );
  await Bun.write(outputPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`wrote ${outputPath}`);
  process.exit(0);
}

const realismOneDay = process.argv.includes('--realism-1m')
  ? await benchmarkRealismOneDay(seed)
  : null;
const memBefore = process.memoryUsage().heapUsed / 1_048_576;

// --- synthetic realism kernels ---
const rasters = buildRasters(seed);
const herd = buildHerd(seed);
// Warmup (JIT) — not measured.
syntheticTick(rasters, herd);
const synthMs: number[] = [];
let checksum = 0;
for (let tickIndex = 0; tickIndex < ticks; tickIndex += 1) {
  const start = performance.now();
  checksum += syntheticTick(rasters, herd);
  synthMs.push(performance.now() - start);
}
const synthStats = stats(synthMs);

const memAfter = process.memoryUsage().heapUsed / 1_048_576;
const memDeltaMb = memAfter - memBefore;
const rasterMb = (FIELDS * CELLS_PER_FIELD * LAYERS * 4 + HERD * 8) / 1_048_576;

const result = {
  kind: 'tick-bench',
  seed,
  ticks,
  budgets: {
    realismFullP95Ms: '<= 500 (provisional, 08)',
  },
  syntheticRealism: {
    ...synthStats,
    unit: 'ms/tick',
    cells: CELLS_PER_FIELD * FIELDS,
    layers: LAYERS,
    herdHead: HERD,
    rasterMb: Number(rasterMb.toFixed(2)),
    checksum: Number(checksum.toFixed(6)),
  },
  ...(realismOneDay === null ? {} : { realismOneDay }),
  memory: {
    heapBeforeMb: Number(memBefore.toFixed(2)),
    heapAfterMb: Number(memAfter.toFixed(2)),
    deltaMb: Number(memDeltaMb.toFixed(2)),
  },
};

console.log(
  `synthetic realism_v1 (${FIELDS}x${CELLS_PER_FIELD.toLocaleString()} cells x${LAYERS} + ${HERD} head): n=${synthStats.n} p50=${synthStats.p50.toFixed(3)}ms p95=${synthStats.p95.toFixed(3)}ms mean=${synthStats.mean.toFixed(3)}ms max=${synthStats.max.toFixed(3)}ms raster=${rasterMb.toFixed(1)}MB checksum=${checksum.toFixed(4)}`,
);
if (realismOneDay !== null) {
  console.log(
    `realism_v1 1m one-day engine ticks: n=${realismOneDay.ticks} total=${realismOneDay.totalMs.toFixed(3)}ms per-tick=[${realismOneDay.perTickMs.map((sample) => sample.toFixed(3)).join(', ')}] grid=${realismOneDay.gridEnabled} cellM=${realismOneDay.cellM ?? 'n/a'} cells=${realismOneDay.cells ?? 'n/a'} hash=${realismOneDay.finalStateHash.slice(0, 12)}`,
  );
}
console.log(
  `memory heap ${memBefore.toFixed(1)}MB -> ${memAfter.toFixed(1)}MB (delta ${memDeltaMb.toFixed(2)}MB)`,
);
console.log('budgets: realism_v1 full p95 <= 500ms/tick (provisional)');

if (jsonPath !== null) {
  await Bun.write(jsonPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`wrote ${jsonPath}`);
}

if (gate) {
  const failures: string[] = [];
  if (!(synthStats.p95 <= 500)) {
    failures.push(
      `synthetic realism p95 ${synthStats.p95.toFixed(3)}ms exceeds 500ms`,
    );
  }
  if (failures.length > 0) {
    console.error(`TICK BENCH GATE FAIL: ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('TICK BENCH GATE PASS');
}
