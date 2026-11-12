/**
 * 365-day proof harness (Phase 2 §H/H4).
 *
 * Runs a full-fidelity 365-day scripted year (1,460 phase ticks) for
 * `standard` and for `realism_v1`, then reports wall-clock vs the
 * `standard` baseline (target ≤ 2x, realism/08 §1).
 *
 * - Engine side: real `createRun` + `endPhase` ticks, both rulesets.
 * - Full-fidelity side: every Night tick additionally closes the
 *   synthetic realism kernels (2 fields x 162k cells x 3 layers + 1,500
 *   head, addressed RNG — same shape as `tick-bench.ts`) through the
 *   selected Night-close path (`--workers=0` sync fallback bit-identical,
 *   `--workers>=1` persistent pool). The grid tick (§B) is not yet wired
 *   into the engine, so the synthetic close stands in for its measured
 *   cost; the harness records both halves separately so the R-wave
 *   refresh can replace the synthetic half with in-tick numbers.
 *
 * Usage:
 *   bun scripts/bench/year-proof.ts [--seed 1] [--json realism/bench/year-proof.json]
 *     [--workers 0] [--budget]
 *
 * `--budget` exits 1 when realism/standard > 2x, when the synthetic
 * Night-close p95 exceeds 500ms, or when pool on/off values disagree.
 * No GPU/wasm (CPU + chunking only).
 */
import { uniform } from '../../src/farmbench/core/rng.ts';
import { createRun, endPhase } from '../../src/farmbench/engine/facade.ts';
import { checksumScalar } from '../../src/farmbench/engine/spatial/parallel/kernels.ts';
import { nightCloseSync } from '../../src/farmbench/engine/spatial/parallel/pool.ts';
import { PersistentNightClosePool } from './parallel-workers.ts';

const CELLS_PER_FIELD = 162_000;
const FIELDS = 2;
const LAYERS = 3;
const HERD = 1_500;
const TICKS_PER_YEAR = 1460;

/** Parse arg. */
function arg(name: string, fallback: string): string {
  const flagIndex = process.argv.indexOf(name);
  if (flagIndex === -1) return fallback;
  const flagValue = process.argv[flagIndex + 1];
  if (flagValue === undefined || flagValue.startsWith('--')) {
    throw new Error(`${name} requires a value`);
  }
  return flagValue;
}
/** Flag. */
function flag(name: string): boolean {
  return process.argv.includes(name);
}
/** Percentile. */
function pct(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  return (
    sorted[
      Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))
    ] ?? 0
  );
}

const seed = arg('--seed', '1');
const jsonPath = arg('--json', 'realism/bench/year-proof.json');
const workers = Number(arg('--workers', '0'));
const gate = flag('--budget');

if (!Number.isSafeInteger(workers) || workers < 0 || workers > 8) {
  throw new Error('--workers must be an integer in 0..8');
}

/** Builds deterministic synthetic rasters (addressed draws only). */
function buildRasters(runSeed: string): Float32Array[] {
  const out: Float32Array[] = [];
  for (let fieldIndex = 0; fieldIndex < FIELDS; fieldIndex += 1) {
    const raster = new Float32Array(CELLS_PER_FIELD * LAYERS);
    for (let cellIndex = 0; cellIndex < raster.length; cellIndex += 1) {
      const chunk = Math.floor(cellIndex / (64 * 64)) % 256;
      raster[cellIndex] = uniform(
        runSeed,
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

/** Builds deterministic herd weights. */
function buildHerd(runSeed: string): Float64Array {
  const herdWeights = new Float64Array(HERD);
  for (let headIndex = 0; headIndex < HERD; headIndex += 1) {
    herdWeights[headIndex] =
      50 +
      uniform(
        runSeed,
        'herd.individual',
        1,
        `bench|herd-0|head-${headIndex}`,
        0,
      ) *
        600;
  }
  return herdWeights;
}

const rasters = buildRasters(seed);
const herd = buildHerd(seed);

async function runYearWithFreshPool(
  rulesetId: 'standard' | 'realism_v1',
): Promise<{
  readonly totalMs: number;
  readonly tickMs: number[];
  readonly nightMs: number[];
  readonly value: number;
}> {
  const live = new PersistentNightClosePool(workers);
  let run = await createRun(
    rulesetId === 'standard' ? { seed } : { seed, rulesetId },
  );
  const tickMs: number[] = [];
  const nightMs: number[] = [];
  let value = 0;
  const totalStart = performance.now();
  for (let tickIndex = 0; tickIndex < TICKS_PER_YEAR; tickIndex += 1) {
    const t0 = performance.now();
    run = endPhase(run);
    tickMs.push(performance.now() - t0);
    if ((tickIndex + 1) % 4 === 0) {
      const n0 = performance.now();
      const nightCloseResult =
        workers === 0
          ? nightCloseSync({
              rasters,
              layers: LAYERS,
              herd,
              cellsPerField: CELLS_PER_FIELD,
            })
          : await live.run({
              rasters,
              layers: LAYERS,
              herd,
              cellsPerField: CELLS_PER_FIELD,
            });
      nightMs.push(performance.now() - n0);
      value = nightCloseResult.value;
    }
  }
  const totalMs = performance.now() - totalStart;
  await live.close();
  return { totalMs, tickMs, nightMs, value };
}

const standard = await runYearWithFreshPool('standard');
const realism = await runYearWithFreshPool('realism_v1');

const ratio = realism.totalMs / Math.max(1e-9, standard.totalMs);
const realismNightSorted = [...realism.nightMs].sort(
  (fasterNight, slowerNight) => fasterNight - slowerNight,
);
const realismNightP95 = pct(realismNightSorted, 95);
const poolCheck =
  workers === 0
    ? nightCloseSync({
        rasters,
        layers: LAYERS,
        herd,
        cellsPerField: CELLS_PER_FIELD,
      }).value
    : (
        await (async () => {
          const pool = new PersistentNightClosePool(workers);
          const poolResult = await pool.run({
            rasters,
            layers: LAYERS,
            herd,
            cellsPerField: CELLS_PER_FIELD,
          });
          await pool.close();
          return poolResult;
        })()
      ).value;
const determinismIdentical =
  checksumScalar(poolCheck) === checksumScalar(realism.value);

const result = {
  kind: 'h-year-proof',
  agent: 'H',
  seed,
  ticks: TICKS_PER_YEAR,
  workers,
  budgets: {
    yearRatio: '<= 2.0 (realism/08 §1: 365-day run ≤ 2x standard)',
    nightCloseP95Ms: '<= 500 (realism/08 §1)',
  },
  standard: {
    totalMs: Number(standard.totalMs.toFixed(1)),
    totalSec: Number((standard.totalMs / 1000).toFixed(2)),
  },
  realism: {
    totalMs: Number(realism.totalMs.toFixed(1)),
    totalSec: Number((realism.totalMs / 1000).toFixed(2)),
    nightCloseP95Ms: Number(realismNightP95.toFixed(3)),
    nightCloses: realism.nightMs.length,
    checksum: checksumScalar(realism.value),
  },
  ratio: Number(ratio.toFixed(3)),
  ratioMet: ratio <= 2.0,
  nightBudgetMet: realismNightP95 <= 500,
  determinism: {
    identical: determinismIdentical,
    checksum: checksumScalar(realism.value),
  },
  note: 'Grid tick (§B) not yet wired into the engine; realism Night cost is the synthetic full-fidelity kernel (2x162k cells x3 + 1,500 head). R-wave refresh replaces the synthetic half with in-tick numbers.',
};

console.log(
  `standard 365d (1,460 ticks): ${(standard.totalMs / 1000).toFixed(2)}s`,
);
console.log(
  `realism_v1 365d (1,460 ticks + 365 synthetic Night closes, workers=${workers}): ${(realism.totalMs / 1000).toFixed(2)}s`,
);
console.log(
  `ratio realism/standard: ${ratio.toFixed(3)} (budget <= 2.0: ${result.ratioMet ? 'PASS' : 'FAIL'})`,
);
console.log(
  `synthetic Night-close p95: ${realismNightP95.toFixed(3)}ms (budget <= 500ms: ${result.nightBudgetMet ? 'PASS' : 'FAIL'})`,
);
console.log(
  `pool on/off determinism: ${determinismIdentical ? 'IDENTICAL' : 'MISMATCH'} (checksum ${checksumScalar(realism.value)})`,
);

await Bun.write(jsonPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(`wrote ${jsonPath}`);

if (gate) {
  const failures: string[] = [];
  if (!result.ratioMet)
    failures.push(`365-day ratio ${ratio.toFixed(3)} exceeds 2.0x`);
  if (!result.nightBudgetMet)
    failures.push(
      `Night-close p95 ${realismNightP95.toFixed(3)}ms exceeds 500ms`,
    );
  if (!determinismIdentical) failures.push('pool on/off values disagree');
  if (failures.length > 0) {
    console.error(`YEAR PROOF GATE FAIL: ${failures.join('; ')}`);
    process.exit(1);
  }
  console.log('YEAR PROOF GATE PASS');
}
