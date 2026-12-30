/**
 * Fixed-seed probe for the sharded-parity lens: does either close path touch
 * canonical run state?
 *
 * Run: bun prompt_results/agent-extra-readiness/spatial/06-sharded-parity-farmer/probes/probe-06-run-state-effect.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  nightCloseShardedInline,
  nightCloseSync,
} from '../../../../../src/farmbench/engine/spatial/parallel/pool.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const before = stateHash(run.state);
const session = createSession(run);
const beforeObservation = JSON.stringify(await invokeTool(session, 'get_observation', {}));

const rasters = [Float32Array.from({ length: 256 }, (_v, i) => (i % 13) / 13)];
const herd = Float64Array.from({ length: 16 }, (_v, i) => 100 + i);
const input = {
  rasters,
  layers: 1,
  herd,
  cellsPerField: 256,
  fieldIds: ['field-0'],
  herdId: 'herd-0',
};
const rasterBefore = Array.from(rasters[0] as Float32Array);
const herdBefore = Array.from(herd);

const sync = nightCloseSync(input);
const sharded = nightCloseShardedInline({ ...input, shardCount: 4 });

const after = stateHash(run.state);
const afterObservation = JSON.stringify(await invokeTool(session, 'get_observation', {}));

console.log(`sync.value=${sync.value} sharded.value=${sharded.value}`);
console.log(`stateHash before=${before}`);
console.log(`stateHash after =${after}`);
console.log(`stateHash unchanged=${before === after}`);
console.log(`observation unchanged=${beforeObservation === afterObservation}`);
console.log(
  `input raster unchanged=${JSON.stringify(Array.from(rasters[0] as Float32Array)) === JSON.stringify(rasterBefore)}`,
);
console.log(
  `input herd unchanged=${JSON.stringify(Array.from(herd)) === JSON.stringify(herdBefore)}`,
);
