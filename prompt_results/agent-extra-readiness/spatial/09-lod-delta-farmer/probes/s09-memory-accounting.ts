import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { gridEntryFor } from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';
import { estimateGridMB } from '/workspace/farmer-bench/src/farmbench/engine/spatial/parallel/lod.ts';
import { GRID_ESTIMATE_LAYERS } from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';

const run: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 1 } });
const s: any = createSession(run);
await invokeTool(s, 'end_phase', {});
const e: any = gridEntryFor('1', 'F-001', s.gridWorld);
const f = e.field;
let bytes = 0;
for (const a of Object.values(f.layers) as Float32Array[]) bytes += a.byteLength;
for (const a of Object.values(f.runningDayQ) as Float32Array[]) bytes += a.byteLength;
for (const a of [f.tickWeight, f.tickWeightThermal, f.qDay, e.thermalUnweighted, e.thermalCount] as Float32Array[]) bytes += a.byteLength;
const cells = f.grid.cells;
console.log(JSON.stringify({
  cells,
  arraysAllocated: Object.keys(f.layers).length + Object.keys(f.runningDayQ).length + 5,
  actualAllocatedMB: Number((bytes / 1048576).toFixed(3)),
  estimateViaGRID_ESTIMATE_LAYERS_MB: Number(estimateGridMB(cells, GRID_ESTIMATE_LAYERS).toFixed(3)),
  gridMemoryMBForEstimate_MB: Number(estimateGridMB(cells, GRID_ESTIMATE_LAYERS).toFixed(3)),
  undercountArrays: 2,
  ratio: Number((bytes / 1048576 / estimateGridMB(cells, GRID_ESTIMATE_LAYERS)).toFixed(4)),
}, null, 2));
