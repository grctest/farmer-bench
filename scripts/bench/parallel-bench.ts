/**
 * Agent H parallel bench (owns: scripts/bench/* new files only).
 * Does NOT edit PRE-frozen `tick-bench.ts`; reuses its synthetic kernel
 * shape (2 fields x 162k cells x 3 layers + 1,500 head, addressed RNG).
 *
 * Usage:
 *   bun scripts/bench/parallel-bench.ts [--ticks 20] [--seed 1]
 *     [--json realism/bench/bench.json] [--budget] [--workers 0,1,2,4,8]
 *
 * - `--budget` (CI gate): exit 1 when realism p95 > 500ms or when worker
 *   counts disagree.
 * - Always verifies 0/1/2/4/8 workers produce identical values.
 */
import { uniform } from '../../src/farmbench/core/rng.ts';
import {
  allocFieldGrid,
  fieldRollup,
  zoneMean,
} from '../../src/farmbench/engine/spatial/layers.ts';
import {
  checksumScalar,
  gridShardSum,
  hashF32,
  herdShardSum,
} from '../../src/farmbench/engine/spatial/parallel/kernels.ts';
import {
  decideLOD,
  estimateGridMB,
} from '../../src/farmbench/engine/spatial/parallel/lod.ts';
import { nightCloseSync } from '../../src/farmbench/engine/spatial/parallel/pool.ts';
import {
  cachedFieldRollup,
  cachedZoneMean,
  createRollupCache,
  markRollupDirty,
  rollupCacheStats,
} from '../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import {
  planGridShards,
  planHerdShards,
} from '../../src/farmbench/engine/spatial/parallel/shards.ts';
import {
  computeDirtyChunks,
  decodeDelta,
  encodeDelta,
} from '../../src/farmbench/engine/spatial/parallel/snapshot-delta.ts';
import { nightCloseParallel } from './parallel-workers.ts';

const CELLS_PER_FIELD = 162_000;
const FIELDS = 2;
const LAYERS = 3;
const HERD = 1_500;

/** Arg. */
function arg(name: string, fallback: string): string {
  const flagIndex = process.argv.indexOf(name);
  if (flagIndex === -1) return fallback;
  const flagValue = process.argv[flagIndex + 1];
  if (flagValue === undefined || flagValue.startsWith('--'))
    throw new Error(`${name} requires a value`);
  return flagValue;
}
/** Flag. */
function flag(name: string): boolean {
  return process.argv.includes(name);
}
/** Pct. */
function pct(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  return (
    sorted[
      Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))
    ] ?? 0
  );
}
/** Stats. */
function stats(s: number[]) {
  const sorted = [...s].sort(
    (lowerSample, higherSample) => lowerSample - higherSample,
  );
  return {
    n: s.length,
    p50: pct(sorted, 50),
    p95: pct(sorted, 95),
    mean:
      s.reduce((runningTotal, sample) => runningTotal + sample, 0) /
      Math.max(1, s.length),
    max: sorted[sorted.length - 1] ?? 0,
  };
}

/** Build rasters. */
function buildRasters(seedKey: string): Float32Array[] {
  const out: Float32Array[] = [];
  for (let fieldIndex = 0; fieldIndex < FIELDS; fieldIndex += 1) {
    const raster = new Float32Array(CELLS_PER_FIELD * LAYERS);
    for (let cellIndex = 0; cellIndex < raster.length; cellIndex += 1) {
      const chunk = Math.floor(cellIndex / (64 * 64)) % 256;
      raster[cellIndex] = uniform(
        seedKey,
        cellIndex % 2 === 0 ? 'grid.soil' : 'grid.weather_noise',
        1,
        `bench|field-${fieldIndex}|chunk-${chunk}`,
        cellIndex % 10_000,
      );
    }
    out.push(raster);
  }
  return out;
}
/** Build herd. */
function buildHerd(seedKey: string, head: number): Float64Array {
  const herdWeights = new Float64Array(head);
  for (let headIndex = 0; headIndex < head; headIndex += 1) {
    herdWeights[headIndex] =
      50 +
      uniform(
        seedKey,
        'herd.individual',
        1,
        `bench|herd-0|head-${headIndex}`,
        0,
      ) *
        600;
  }
  return herdWeights;
}

const ticks = Number(arg('--ticks', '20'));
const seed = arg('--seed', '1');
const jsonPath = arg('--json', 'realism/bench/bench.json');
const gate = flag('--budget');
const workersOpt = arg('--workers', '0,1,2,4,8');
const workerCounts = workersOpt
  .split(',')
  .map((workerCountText) => Number(workerCountText.trim()));

if (!Number.isSafeInteger(ticks) || ticks < 1 || ticks > 200)
  throw new Error('--ticks must be 1..200');
for (const workerCount of workerCounts) {
  if (!Number.isSafeInteger(workerCount) || workerCount < 0 || workerCount > 8)
    throw new Error('--workers entries must be 0..8');
}

const rasters = buildRasters(seed);
const herd = buildHerd(seed, HERD);

// --- profile top-10 (single-threaded sections, JIT-warmed) ---
gridShardSum({
  raster: rasters[0] as Float32Array,
  layers: LAYERS,
  start: 0,
  end: (rasters[0] as Float32Array).length,
});
herdShardSum({ weights: herd, start: 0, end: herd.length });
const prof: { name: string; ms: number }[] = [];
/** Time section. */
async function timeSection(
  name: string,
  fn: () => void | Promise<void>,
): Promise<void> {
  const t0 = performance.now();
  await fn();
  prof.push({ name, ms: performance.now() - t0 });
}
const prev = (rasters[0] as Float32Array).slice();
(prev[0] as number) += 0;
// mutate one cell to make a dirty chunk for delta profiling
const curr = (rasters[0] as Float32Array).slice();
curr[10] = (curr[10] ?? 0) + 1;

await timeSection('build-rasters-already-done', () => {});
await timeSection('plan-grid-shards', () => {
  for (let repetitionIndex = 0; repetitionIndex < 50; repetitionIndex += 1)
    planGridShards('field-0', CELLS_PER_FIELD * LAYERS, 8);
});
await timeSection('plan-herd-shards', () => {
  for (let repetitionIndex = 0; repetitionIndex < 200; repetitionIndex += 1)
    planHerdShards('herd-0', HERD, 8);
});
await timeSection('grid-shard-sum', () => {
  for (const raster of rasters)
    gridShardSum({ raster, layers: LAYERS, start: 0, end: raster.length });
});
await timeSection('herd-shard-sum', () => {
  herdShardSum({ weights: herd, start: 0, end: herd.length });
});
await timeSection('sorted-merge', () => {
  nightCloseSync({
    rasters,
    layers: LAYERS,
    herd,
    cellsPerField: CELLS_PER_FIELD,
  });
});
await timeSection('hash-f32', () => {
  hashF32(rasters[0] as Float32Array);
});
await timeSection('lod-decide', () => {
  for (let repetitionIndex = 0; repetitionIndex < 1000; repetitionIndex += 1) {
    decideLOD({
      base1mCells: 324_000,
      layers: 12,
      requestedCellM: 1,
      maxGridMB: 256,
    });
  }
});
await timeSection('delta-compute-dirty', () => {
  computeDirtyChunks(prev, curr, 4096);
});
await timeSection('delta-encode+decode', () => {
  const dirty = computeDirtyChunks(prev, curr, 4096);
  const encodedDelta = encodeDelta(curr, dirty, 4096);
  decodeDelta(prev, encodedDelta);
});
const profTotal = prof.reduce(
  (runningTotal, profile) => runningTotal + profile.ms,
  0,
);
const top10 = [...prof]
  .sort((firstProfile, secondProfile) => secondProfile.ms - firstProfile.ms)
  .slice(0, 10)
  .map((profileEntry) => ({
    ...profileEntry,
    pct:
      profTotal === 0
        ? 0
        : Number(((profileEntry.ms / profTotal) * 100).toFixed(1)),
  }));

// --- determinism across worker counts + timed Night-close per count ---
const perWorker: Record<
  string,
  { ms: ReturnType<typeof stats>; value: number; hash: string }
> = {};
let referenceValue = 0;
let referenceHash = '';
for (const workerCount of workerCounts) {
  const samples: number[] = [];
  let value = 0;
  for (let tickIndex = 0; tickIndex < ticks; tickIndex += 1) {
    const t0 = performance.now();
    const nightCloseResult =
      workerCount === 0
        ? nightCloseSync({
            rasters,
            layers: LAYERS,
            herd,
            cellsPerField: CELLS_PER_FIELD,
          })
        : await nightCloseParallel(
            { rasters, layers: LAYERS, herd, cellsPerField: CELLS_PER_FIELD },
            workerCount,
          );
    samples.push(performance.now() - t0);
    value = nightCloseResult.value;
  }
  const sampleStats = stats(samples);
  const checksumHash = hashF32(Float32Array.from([checksumScalar(value)]));
  if (workerCount === workerCounts[0]) {
    referenceValue = value;
    referenceHash = checksumHash;
  }
  perWorker[String(workerCount)] = {
    ms: sampleStats,
    value: checksumScalar(value),
    hash: checksumHash,
  };
}
const identical = Object.values(perWorker).every(
  (workerResult) => workerResult.hash === referenceHash,
);

// --- scaling table: cells x heads x cellM -> ms/tick (sync path) ---
const scaling: {
  cells: number;
  heads: number;
  cellM: number;
  msPerTick: number;
  estMB: number;
}[] = [];
for (const cellM of [1, 5, 10] as const) {
  for (const [cells, heads] of [
    [10_000, 60],
    [40_500, 300],
    [162_000, 1500],
  ] as const) {
    const rasterList: Float32Array[] = [];
    for (let fieldIndex = 0; fieldIndex < 2; fieldIndex += 1) {
      const arr = new Float32Array(
        Math.floor(cells / (cellM * cellM)) * LAYERS || LAYERS,
      );
      for (let cellIndex = 0; cellIndex < arr.length; cellIndex += 1)
        arr[cellIndex] = (cellIndex % 97) / 97;
      rasterList.push(arr);
    }
    const herdHeadWeights = new Float64Array(heads).fill(300);
    const t0 = performance.now();
    const reps = 10;
    for (
      let repetitionIndex = 0;
      repetitionIndex < reps;
      repetitionIndex += 1
    ) {
      nightCloseSync({
        rasters: rasterList,
        layers: LAYERS,
        herd: herdHeadWeights,
        cellsPerField: Math.floor(cells / (cellM * cellM)) || 1,
      });
    }
    scaling.push({
      cells,
      heads,
      cellM,
      msPerTick: Number(((performance.now() - t0) / reps).toFixed(4)),
      estMB: Number(
        estimateGridMB(
          2 * (Math.floor(cells / (cellM * cellM)) || 1),
          12,
        ).toFixed(2),
      ),
    });
  }
}

// --- roll-up cache warm -> bump -> re-read coherence ---
const rollupCoherence = (() => {
  const field = allocFieldGrid('bench-field', 4, 4, 1, {
    nitrogenKgHa: 10,
    phosphorusKgHa: 5,
    potassiumKgHa: 5,
    ph: 7,
    organicMatterPct: 3,
    moistureMm: 20,
    fieldCapacityMm: 30,
    wiltingPointMm: 10,
  });
  const left = [{ startRow: 0, startCol: 0, rows: 4, cols: 2 }];
  const right = [{ startRow: 0, startCol: 2, rows: 4, cols: 2 }];
  for (
    let cellIndex = 0;
    cellIndex < field.layers.nitrogenKgHa.length;
    cellIndex += 1
  ) {
    field.layers.nitrogenKgHa[cellIndex] = 10 + cellIndex;
  }
  const cache = createRollupCache('bench-rollup');
  const freshBefore = zoneMean(field, 'nitrogenKgHa', left);
  const firstRead = cachedZoneMean(
    cache,
    field,
    'nitrogenKgHa',
    'z-left',
    left,
  );
  const secondRead = cachedZoneMean(
    cache,
    field,
    'nitrogenKgHa',
    'z-left',
    left,
  );
  const warm = rollupCacheStats(cache);
  // Mutate the raster without bumping: the memo must still serve the old mean
  // and the recompute must differ, proving invalidation is load-bearing.
  field.layers.nitrogenKgHa[0] = (field.layers.nitrogenKgHa[0] ?? 0) + 1000;
  const freshAfter = zoneMean(field, 'nitrogenKgHa', left);
  const staleRead = cachedZoneMean(
    cache,
    field,
    'nitrogenKgHa',
    'z-left',
    left,
  );
  markRollupDirty(cache, 'bench-bump');
  const recomputed = cachedZoneMean(
    cache,
    field,
    'nitrogenKgHa',
    'z-left',
    left,
  );
  const bumped = rollupCacheStats(cache);
  const zones = [
    { zoneId: 'z-left', acres: 1, strips: left },
    { zoneId: 'z-right', acres: 3, strips: right },
  ] as const;
  const fieldRollupCached = cachedFieldRollup(
    cache,
    field,
    'nitrogenKgHa',
    zones,
  );
  const fieldRollupFresh = fieldRollup(
    [
      zoneMean(field, 'nitrogenKgHa', left),
      zoneMean(field, 'nitrogenKgHa', right),
    ],
    [1, 3],
  );
  const coherent =
    firstRead === freshBefore &&
    secondRead === freshBefore &&
    warm.hits === 1 &&
    warm.misses === 1 &&
    staleRead === freshBefore &&
    freshAfter !== freshBefore &&
    recomputed === freshAfter &&
    bumped.version === warm.version + 1 &&
    fieldRollupCached === fieldRollupFresh;
  return {
    coherent,
    warm: { version: warm.version, hits: warm.hits, misses: warm.misses },
    afterBump: {
      version: bumped.version,
      hits: bumped.hits,
      misses: bumped.misses,
      staleEntries: bumped.staleEntries,
      lastBumpReason: bumped.lastBumpReason,
    },
    coherentReread: recomputed === freshAfter,
    fieldRollupMatchesFresh: fieldRollupCached === fieldRollupFresh,
  };
})();

// --- budgets ---
const realismP95 = perWorker['0']?.ms.p95 ?? 0;
const budgetsMet = {
  determinismIdentical: identical,
  realismP95Ms: Number(realismP95.toFixed(3)),
  realismBudgetMs: 500,
  realismMet: realismP95 <= 500,
};

const result = {
  kind: 'h-parallel-bench',
  agent: 'H',
  seed,
  ticks,
  workerCounts,
  budgets: {
    realismFullP95Ms: '<= 500 (realism/08)',
  },
  determinism: {
    identical,
    referenceValue: checksumScalar(referenceValue),
    referenceHash,
  },
  rollupCache: rollupCoherence,
  perWorker,
  profileTop: top10,
  scaling,
  lodGuard: {
    maxGridMBDefault: 256,
    fullFidelity12LayersMB: Number(
      estimateGridMB(CELLS_PER_FIELD * FIELDS, 12).toFixed(2),
    ),
    decision: decideLOD({
      base1mCells: CELLS_PER_FIELD * FIELDS,
      layers: 12,
      requestedCellM: 1,
      maxGridMB: 8,
    }),
  },
  budgetsMet,
  memory: {
    heapMB: Number((process.memoryUsage().heapUsed / 1_048_576).toFixed(2)),
    rasterMB: Number(
      ((FIELDS * CELLS_PER_FIELD * LAYERS * 4 + HERD * 8) / 1_048_576).toFixed(
        2,
      ),
    ),
  },
};

console.log(
  `determinism 0/1/2/4/8 identical: ${identical} (hash ${referenceHash}, value ${checksumScalar(referenceValue)})`,
);
for (const [workerCount, perfEntry] of Object.entries(perWorker)) {
  console.log(
    `workers=${workerCount}: p50=${perfEntry.ms.p50.toFixed(3)}ms p95=${perfEntry.ms.p95.toFixed(3)}ms mean=${perfEntry.ms.mean.toFixed(3)}ms max=${perfEntry.ms.max.toFixed(3)}ms`,
  );
}
console.log('profile top (ms share of instrumented sections):');
for (const profileEntry of top10)
  console.log(
    `  ${profileEntry.name}: ${profileEntry.ms.toFixed(3)}ms (${profileEntry.pct}%)`,
  );
console.log('scaling (cells x heads x cellM -> ms/tick):');
for (const scalingRow of scaling)
  console.log(
    `  ${scalingRow.cells}cells x${scalingRow.heads}head cellM=${scalingRow.cellM}: ${scalingRow.msPerTick}ms/tick est${scalingRow.estMB}MB`,
  );
console.log(
  `budgets: realism p95 ${realismP95.toFixed(3)}ms <= 500: ${budgetsMet.realismMet}; determinism: ${identical}`,
);
console.log(
  `rollup cache coherence (warm v${rollupCoherence.warm.version} -> bump v${rollupCoherence.afterBump.version}, reread coherent): ${rollupCoherence.coherent}`,
);

await Bun.write(jsonPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(`wrote ${jsonPath}`);
await Bun.write(
  'realism/bench/H-profile-top10.json',
  `${JSON.stringify({ seed, top: top10 }, null, 2)}\n`,
);
await Bun.write(
  'realism/bench/H-scaling-table.md',
  `# H scaling table (seed ${seed}, ${ticks} ticks)\n\n| cells/field | heads | cellM | ms/tick | est MB (12 layers, 2 fields) |\n|---|---|---|---|---|\n${scaling.map((scalingRow) => `| ${scalingRow.cells.toLocaleString('en-US')} | ${scalingRow.heads.toLocaleString('en-US')} | ${scalingRow.cellM} | ${scalingRow.msPerTick} | ${scalingRow.estMB} |`).join('\n')}\n\nDeterminism: ${identical ? 'IDENTICAL' : 'MISMATCH'} across workers ${workerCounts.join('/')} (hash \`${referenceHash}\`).\nRealism p95 ${realismP95.toFixed(3)}ms vs 500ms budget: ${budgetsMet.realismMet ? 'PASS' : 'FAIL'}.\n`,
);
console.log(
  'wrote realism/bench/H-profile-top10.json + realism/bench/H-scaling-table.md',
);

if (gate) {
  const failures: string[] = [];
  if (!identical) failures.push('worker counts disagree');
  if (!rollupCoherence.coherent)
    failures.push('rollup cache warm/bump/reread incoherent');
  if (!budgetsMet.realismMet)
    failures.push(`realism p95 ${realismP95.toFixed(3)}ms > 500ms`);
  if (failures.length > 0) {
    console.error(`BENCH GATE FAIL: ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('BENCH GATE PASS');
}
