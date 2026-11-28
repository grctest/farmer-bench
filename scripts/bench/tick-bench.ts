/**
 * PRE perf harness: standard engine ticks + synthetic realism_v1 kernels.
 *
 * - standard: real `endPhase` ticks on the canonical starting farm.
 * - realism_v1 (synthetic): procedural SoA stubs — 2 fields x 162k cells
 *   (Float32Array, seeded via reserved `grid.*` streams) + 1,500-head herd
 *   (Float64Array, `herd.individual` draws). No engine behavior; measures
 *   the kernel budget Agents B/F/H must fit inside.
 *
 * Usage: bun scripts/bench/tick-bench.ts [--ticks 40] [--seed 1] [--json out.json] [--budget] [--realism-1m]
 *
 * --budget (Phase 2 §H/H2, RFC 0002 shape): exit 1 when the standard p95
 * exceeds baseline x1.1 or the synthetic realism p95 exceeds 500ms.
 * Without the flag the script only reports (PRE-frozen default unchanged).
 */
import { uniform } from '../../src/farmbench/core/rng.ts';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../src/farmbench/engine/facade.ts';
import {
  gridTickEnabled,
  resetGridTickStore,
} from '../../src/farmbench/engine/spatial/grid-tick.ts';

const CELLS_PER_FIELD = 162_000;
const FIELDS = 2;
const LAYERS = 3;
const HERD = 1_500;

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

/** Percentile. */
function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const rank = Math.min(
    sorted.length - 1,
    Math.floor((p / 100) * sorted.length),
  );
  return sorted[rank] ?? 0;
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
      rulesetId: 'realism_v1',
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

const ticks = Number(parseArg('--ticks', '40'));
const seed = parseArg('--seed', '1');
const jsonPath = process.argv.includes('--json')
  ? parseArg('--json', 'realism/bench/bench.json')
  : null;
const gate = process.argv.includes('--budget');

if (!Number.isSafeInteger(ticks) || ticks < 1 || ticks > 1460) {
  throw new Error('--ticks must be an integer in 1..1460');
}

const realismOneDay = process.argv.includes('--realism-1m')
  ? await benchmarkRealismOneDay(seed)
  : null;
const memBefore = process.memoryUsage().heapUsed / 1_048_576;

// --- standard engine ticks ---
const run = await createRun({ seed });
let current = run;
const tickMs: number[] = [];
for (let tickIndex = 0; tickIndex < ticks; tickIndex += 1) {
  const start = performance.now();
  current = endPhase(current);
  tickMs.push(performance.now() - start);
}
const standardStats = stats(tickMs);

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
    standardP95Ms: '<= baseline*1.1 (see realism/baseline/baseline.perf.json)',
    realismFullP95Ms: '<= 500 (provisional, 08)',
  },
  standard: {
    ...standardStats,
    unit: 'ms/tick',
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
  `standard engine tick: n=${standardStats.n} p50=${standardStats.p50.toFixed(3)}ms p95=${standardStats.p95.toFixed(3)}ms mean=${standardStats.mean.toFixed(3)}ms max=${standardStats.max.toFixed(3)}ms`,
);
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
console.log(
  'budgets: standard p95 <= baseline x1.1; realism_v1 full p95 <= 500ms/tick (provisional)',
);

if (jsonPath !== null) {
  await Bun.write(jsonPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`wrote ${jsonPath}`);
}

if (gate) {
  const failures: string[] = [];
  let baselineP95: number | null = null;
  try {
    const base = JSON.parse(
      await Bun.file('realism/baseline/2026-11-11/baseline.perf.json').text(),
    ) as { standard: { seed1: { p95Ms: number } } };
    baselineP95 = base.standard.seed1.p95Ms;
  } catch {
    baselineP95 = null;
  }
  if (baselineP95 !== null && !(standardStats.p95 <= baselineP95 * 1.1)) {
    failures.push(
      `standard p95 ${standardStats.p95.toFixed(3)}ms exceeds baseline x1.1 (${(baselineP95 * 1.1).toFixed(3)}ms)`,
    );
  }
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
