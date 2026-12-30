/**
 * Fixed-seed probe for the sharded-parity lens: the live notice input shape.
 *
 * 1. Build the exact entry `shardParityNoticeForEntry` reads (18 per-layer
 *    rasters of `grid.cells` floats) and fill them with varied, realistic
 *    values, then report whether the notice calls the two paths bit-identical.
 * 2. Confirm the agent-visible `get_grid_status` tool publishes no parity
 *    evidence.
 *
 * Run: bun prompt_results/agent-extra-readiness/spatial/06-sharded-parity-farmer/probes/probe-05-parity-notice-realistic.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  ensureFieldGrid,
  shardParityNoticeForEntry,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const clock = { day: 1, yearIndex: 0, phase: 'morning' } as never;
const entry = ensureFieldGrid({
  seed,
  fieldId: 'F-PARITY',
  widthM: 63,
  lengthM: 63,
  requestedCellM: 1,
  soils: {
    nitrogenKgHa: 52.5,
    phosphorusKgHa: 18,
    potassiumKgHa: 130,
    ph: 6.5,
    organicMatterPct: 3,
    moistureMm: 140,
    fieldCapacityMm: 200,
    wiltingPointMm: 80,
  },
});
// Fill every layer with non-uniform Float32 values so the reduction is not
// a sum of identical constants (the condition the synthetic harness enjoys).
let state = 12345;
const next = (): number => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
};
for (const raster of Object.values(entry.field.layers)) {
  for (let cell = 0; cell < raster.length; cell += 1) raster[cell] = next() * 40;
}
const notice = shardParityNoticeForEntry(entry, 'F-PARITY', clock);
console.log('== shardParityNoticeForEntry on non-uniform 18-layer rasters ==');
console.log(JSON.stringify(notice.metadata, null, 2));
console.log(`message=${notice.message}`);

const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog, shardParityCheckEnabled: true });
const session = createSession(run);
const result = await invokeTool(session, 'get_grid_status', {});
const payload = JSON.stringify(result);
console.log('\n== get_grid_status parity surface ==');
console.log(`mentions parity=${/parity/i.test(payload)}`);
console.log(`payload bytes=${payload.length}`);
