/**
 * Fixed-seed (seed=1) probe for the sharded-parity lens.
 *
 * Compares the single-threaded reference Night close (`nightCloseSync` ->
 * `referenceNightClose`) with the inline sharded path
 * (`nightCloseShardedInline`) on:
 *   1. the exact synthetic input `runPerformanceProfile` builds (1024 cells,
 *      1 layer, 128 herd, fieldIds ['field-0']);
 *   2. a grid-tick-shaped input (18 LAYER_NAMES rasters, 0 herd, 4 shards);
 *   3. a wide-dynamic-range float input that stresses float association.
 *
 * Reports value, per-shard bit identity (`Object.is`), the 6dp canonical
 * checksum, and the `hashF32` digest for every shard count, plus the
 * `verifyNightCloseParity` result.
 *
 * Run: bun prompt_results/agent-extra-readiness/spatial/06-sharded-parity-farmer/probes/probe-01-parity-identity.seed1.ts
 */
import {
  checksumScalar,
  hashF32,
  referenceNightClose,
} from '../../../../../src/farmbench/engine/spatial/parallel/kernels.ts';
import {
  type NightCloseInput,
  nightCloseShardedInline,
  nightCloseSync,
  verifyNightCloseParity,
} from '../../../../../src/farmbench/engine/spatial/parallel/pool.ts';

function syntheticPerformanceInput(cells = 1_024): NightCloseInput {
  return {
    rasters: [
      Float32Array.from(
        { length: cells },
        (_value, index) => ((index % 17) + 1) / 17,
      ),
    ],
    layers: 1,
    herd: Float64Array.from(
      { length: 128 },
      (_value, index) => 300 + (index % 50),
    ),
    cellsPerField: cells,
    fieldIds: ['field-0'],
    herdId: 'herd-0',
  };
}

function gridTickShapedInput(cells = 4_000, layers = 18): NightCloseInput {
  const rasters: Float32Array[] = [];
  for (let layer = 0; layer < layers; layer += 1) {
    const raster = new Float32Array(cells);
    for (let cell = 0; cell < cells; cell += 1) {
      raster[cell] = (Math.imul(cell + 1, 2654435761) >>> 0) / 4294967296;
    }
    rasters.push(raster);
  }
  return {
    rasters,
    layers,
    herd: new Float64Array(0),
    cellsPerField: cells,
    fieldIds: ['field-0'],
    herdId: 'herd-0',
  };
}

function wideDynamicRangeInput(cells = 2_048): NightCloseInput {
  const raster = new Float32Array(cells);
  for (let cell = 0; cell < cells; cell += 1) {
    raster[cell] = cell % 2 === 0 ? 1e6 : 1e-6;
  }
  return {
    rasters: [raster],
    layers: 1,
    herd: Float64Array.from({ length: 32 }, (_v, i) => 1e5 + i),
    cellsPerField: cells,
    fieldIds: ['field-0'],
    herdId: 'herd-0',
  };
}

function report(tag: string, input: NightCloseInput): void {
  const sync = nightCloseSync(input);
  const reference = referenceNightClose(
    input.rasters,
    input.layers,
    input.herd,
    input.cellsPerField,
  );
  console.log(`\n== ${tag} ==`);
  console.log(
    `sync.value=${sync.value} workers=${sync.workers} fallback=${sync.fallback}`,
  );
  console.log(
    `referenceNightClose==sync.value: ${Object.is(reference, sync.value)}`,
  );
  console.log(
    `sync checksumScalar=${checksumScalar(sync.value)} hashF32=${hashF32([sync.value])}`,
  );
  for (const shardCount of [1, 2, 4, 8]) {
    const sharded = nightCloseShardedInline({ ...input, shardCount });
    const bitIdentical = Object.is(sync.value, sharded.value);
    const checksumIdentical =
      checksumScalar(sync.value) === checksumScalar(sharded.value);
    console.log(
      `shards=${shardCount} value=${sharded.value} workers=${sharded.workers} ` +
        `fallback=${sharded.fallback} delta=${sharded.value - sync.value} ` +
        `bitIdentical=${bitIdentical} checksumIdentical=${checksumIdentical} ` +
        `digest=${hashF32([sharded.value])}`,
    );
  }
  const parity = verifyNightCloseParity({
    ...input,
    shardCount: 4,
  });
  console.log(
    `verifyNightCloseParity(shardCount=4)=${JSON.stringify(parity)}`,
  );
}

report('synthetic performance input (1024 cells, 1 layer, 128 herd)', syntheticPerformanceInput());
report('grid-tick-shaped input (4000 cells, 18 layers, 0 herd)', gridTickShapedInput());
report('wide dynamic range input', wideDynamicRangeInput());

console.log('\n== hashF32 byte-width check ==');
console.log(
  `hashF32([1.5]) = ${hashF32([1.5])} (float64 bytes over 8 bytes)` ,
);
