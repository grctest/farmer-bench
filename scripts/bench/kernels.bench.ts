/**
 * mitata microbenchmarks for the FarmBench core primitives and kernels.
 *
 * Deterministic and self-contained: fixed seeds, pre-built fixtures and
 * pre-allocated typed arrays (nothing large is allocated inside a timed
 * function), no arguments parsed and no files written.
 *
 * Usage: bun scripts/bench/kernels.bench.ts
 */
import { bench, do_not_optimize, group, run, summary } from 'mitata';
import {
  canonicalHash,
  canonicalStringify,
  canonicalStringifyCached,
} from '../../src/farmbench/core/canonical.ts';
import {
  allocateMoney,
  applyRatioHalfEven,
  moneyFromCents,
} from '../../src/farmbench/core/money.ts';
import { compensatedSum } from '../../src/farmbench/core/numerics.ts';
import {
  beta,
  gamma,
  normal,
  poisson,
  uniform,
} from '../../src/farmbench/core/rng.ts';
import { waterCellTick } from '../../src/farmbench/engine/spatial/kernels.ts';
import { gridShardSum } from '../../src/farmbench/engine/spatial/parallel/kernels.ts';

const SEED = 'kernels-bench';

// --- rng fixtures: warm the uniform cache so draws measure the hit path ---
const WARM_KEYS = 256;
for (let index = 0; index < WARM_KEYS; index += 1) {
  uniform(SEED, 'weather', 1, 'day', index);
}
let warmCursor = 0;

// --- canonical fixture: a representative nested engine-state shape ---
const SHARED_SOIL = { nitrogen: 12.5, phosphorus: 8.25, potassium: 141 };
const CANONICAL_FIXTURE = {
  tick: 1460,
  day: 365,
  cashCents: 123_456_789,
  fields: Array.from({ length: 8 }, (_, fieldIndex) => ({
    id: `field-${fieldIndex}`,
    areaHa: 40 + fieldIndex * 7.5,
    soil: SHARED_SOIL,
    crop: {
      id: fieldIndex % 2 === 0 ? 'wheat' : 'maize',
      stage: 'vegetative',
      gdd: 412.75 + fieldIndex,
    },
    grid: { cellM: 5, layers: ['soil', 'water', 'thermal'] },
  })),
  livestock: {
    layers: { head: 1200, healthPct: 93.5 },
    dairy: { head: 40, scc: 120 },
  },
  weather: { temperatureC: 18.25, precipitationMm: 4.5, windKph: 12 },
  ledger: Array.from({ length: 16 }, (_, entryIndex) => [
    entryIndex,
    -entryIndex * 1250,
    `entry-${entryIndex}`,
  ]),
  tags: new Set(['bench', 'canonical', 'nested']),
  meta: new Map<string, unknown>([
    ['version', 1],
    ['seed', SEED],
  ]),
};

// --- money / numerics fixtures ---
const ALLOCATION_TOTAL = moneyFromCents(1_234_567);
const ALLOCATION_WEIGHTS = [3, 5, 7, 11, 13, 17];
const NUMERIC_SAMPLES = Float64Array.from(
  { length: 4096 },
  (_, index) => (index % 97) / 97 + index * 1e-3,
);

// --- spatial kernel fixtures ---
const WATER_INPUT = {
  waterMm: 42.5,
  precipMm: 6.25,
  et0Mm: 3.5,
  fieldCapacityMm: 60,
  wiltingPointMm: 12,
  tile01: 0.35,
  compaction01: 0.2,
};
const CELLS_PER_FIELD = 162_000;
const LAYERS = 3;
const RASTER = new Float32Array(CELLS_PER_FIELD * LAYERS);
for (let cellIndex = 0; cellIndex < RASTER.length; cellIndex += 1) {
  RASTER[cellIndex] = ((cellIndex * 37) % 1000) / 1000;
}

group('rng', () => {
  summary(() => {
    bench('uniform (warm cache)', () => {
      warmCursor = (warmCursor + 1) % WARM_KEYS;
      do_not_optimize(uniform(SEED, 'weather', 1, 'day', warmCursor));
    });
    bench('normal', () => {
      do_not_optimize(normal(SEED, 'livestock', 1, 'day', 7, 100, 15));
    });
    bench('poisson (mean 12)', () => {
      do_not_optimize(poisson(12, SEED, 'events', 1, 'day', 3));
    });
    bench('gamma (shape 2.5, scale 1.5)', () => {
      do_not_optimize(gamma(2.5, 1.5, SEED, 'water', 1, 'day', 5));
    });
    bench('beta (alpha 2, beta 5)', () => {
      do_not_optimize(beta(2, 5, SEED, 'genetics', 1, 'day', 9));
    });
  });
});

group('canonical', () => {
  summary(() => {
    bench('canonicalStringify (nested)', () => {
      do_not_optimize(canonicalStringify(CANONICAL_FIXTURE));
    });
    bench('canonicalStringifyCached (nested)', () => {
      do_not_optimize(canonicalStringifyCached(CANONICAL_FIXTURE));
    });
    bench('canonicalHash (nested)', () => {
      do_not_optimize(canonicalHash(CANONICAL_FIXTURE));
    });
  });
});

group('money', () => {
  summary(() => {
    bench('allocateMoney (6 weights)', () => {
      do_not_optimize(allocateMoney(ALLOCATION_TOTAL, ALLOCATION_WEIGHTS));
    });
    bench('applyRatioHalfEven (7/13)', () => {
      do_not_optimize(applyRatioHalfEven(123_456, 7, 13));
    });
  });
});

group('numerics', () => {
  summary(() => {
    bench('compensatedSum (4096 values)', () => {
      do_not_optimize(compensatedSum(NUMERIC_SAMPLES));
    });
  });
});

group('spatial kernels', () => {
  summary(() => {
    bench('waterCellTick', () => {
      do_not_optimize(waterCellTick(WATER_INPUT));
    });
    bench('gridShardSum (162k cells x 3 layers)', () => {
      do_not_optimize(
        gridShardSum({
          raster: RASTER,
          layers: LAYERS,
          start: 0,
          end: RASTER.length,
        }),
      );
    });
  });
});

await run();
