/**
 * Agent F bench: per-head kernels for 1,500 layers + 2,500 broilers.
 *
 * Measures ensureIndividuals + advanceAnimalsSeir + cohortHealth + dairyPerCow
 * over repeated Night ticks (seeded, deterministic). Prints p50/p95/mean/max
 * and optionally writes JSON (--json out.json).
 *
 * Usage: bun scripts/bench/livestock-cohorts-bench.ts [--ticks 20] [--seed 1] [--json out.json]
 */
import {
  advanceAnimalsSeir,
  cohortHealth,
  dairyPerCow,
  ensureIndividuals,
} from '../../src/farmbench/engine/livestock-cohorts.ts';
import type { HerdState } from '../../src/farmbench/engine/state/types.ts';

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

const ticks = Number(parseArg('--ticks', '20'));
const seed = parseArg('--seed', '1');
const jsonPath = process.argv.includes('--json')
  ? parseArg('--json', 'realism/bench/livestock-cohorts.json')
  : null;

if (!Number.isSafeInteger(ticks) || ticks < 1 || ticks > 200) {
  throw new Error('--ticks must be an integer in 1..200');
}

const layers: HerdState = {
  id: 'H-BENCH-L',
  speciesId: 'layer',
  head: 1_500,
  valueCents: 1_500 * 800,
  healthPct: 93,
  avgWeightKg: 1.8,
  daysSinceBirth: 200,
};
const broilers: HerdState = {
  id: 'H-BENCH-B',
  speciesId: 'broiler',
  head: 2_500,
  valueCents: 2_500 * 400,
  healthPct: 95,
  avgWeightKg: 1.5,
  daysSinceBirth: 30,
};
const dairy: HerdState = {
  id: 'H-BENCH-D',
  speciesId: 'dairy_cow',
  head: 40,
  valueCents: 40 * 200_000,
  healthPct: 95,
  lactationDay: 120,
  scc: 120,
};

const layerTable = ensureIndividuals(layers, {
  seed,
  yearIndex: 0,
  day: 200,
  phase: 'night',
});
const broilerTable = ensureIndividuals(broilers, {
  seed,
  yearIndex: 0,
  day: 200,
  phase: 'night',
});
const dairyTable = ensureIndividuals(dairy, {
  seed,
  yearIndex: 0,
  day: 200,
  phase: 'night',
});
console.log(
  `tables: layers=${layerTable.animals.length} (sentinel=${layerTable.sentinel}) ` +
    `broilers=${broilerTable.animals.length} (sentinel=${broilerTable.sentinel}) ` +
    `dairy=${dairyTable.animals.length}`,
);

let layerAnimals = layerTable.animals;
let broilerAnimals = broilerTable.animals;
let dairyAnimals = dairyTable.animals;
// Warmup (JIT) — not measured.
layerAnimals = advanceAnimalsSeir(layerAnimals, {
  seed,
  yearIndex: 0,
  day: 200,
  phase: 'night',
  penPressure: { '*': 0.01 },
});

const samples: number[] = [];
for (let tickIndex = 0; tickIndex < ticks; tickIndex += 1) {
  const day = 200 + (tickIndex % 100);
  const start = performance.now();
  layerAnimals = advanceAnimalsSeir(layerAnimals, {
    seed,
    yearIndex: 0,
    day,
    phase: 'night',
    penPressure: { '*': 0.01 },
  });
  broilerAnimals = advanceAnimalsSeir(broilerAnimals, {
    seed,
    yearIndex: 0,
    day,
    phase: 'night',
    penPressure: { '*': 0.01 },
  });
  dairyAnimals = advanceAnimalsSeir(dairyAnimals, {
    seed,
    yearIndex: 0,
    day,
    phase: 'night',
    penPressure: { '*': 0.004 },
  });
  const rollL = cohortHealth(layerAnimals);
  const rollB = cohortHealth(broilerAnimals);
  const tank = dairyPerCow(dairyAnimals, { currentTick: day * 4 });
  void rollL;
  void rollB;
  void tank;
  samples.push(performance.now() - start);
}

const sorted = [...samples].sort(
  (lowerSample, higherSample) => lowerSample - higherSample,
);
const mean =
  samples.reduce((runningTotal, sample) => runningTotal + sample, 0) /
  Math.max(1, samples.length);
const result = {
  ticks,
  seed,
  head: { layers: 1_500, broilers: 2_500, dairy: 40 },
  ms: {
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    mean,
    max: sorted[sorted.length - 1] ?? 0,
  },
};
console.log(
  'livestock-cohorts tick (1500 layers + 2500 broilers + 40 dairy): ' +
    `p50=${result.ms.p50.toFixed(2)}ms p95=${result.ms.p95.toFixed(2)}ms ` +
    `mean=${result.ms.mean.toFixed(2)}ms max=${result.ms.max.toFixed(2)}ms`,
);
if (jsonPath !== null) {
  await Bun.write(jsonPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`wrote ${jsonPath}`);
}
