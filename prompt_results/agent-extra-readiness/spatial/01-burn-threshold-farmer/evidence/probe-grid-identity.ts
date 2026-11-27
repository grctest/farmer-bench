import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
import { gridEntryFor, resetGridTickStore } from './src/farmbench/engine/spatial/grid-tick.ts';

resetGridTickStore();
const run = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 } });
const s = createSession(run);
const f = s.run.state.fields[0] as any;
const out: any = { requestedCellM: f.gridRef.cellM, widthM: f.widthM, lengthM: f.lengthM, samples: [] };
await invokeTool(s, 'end_phase', {});
let prev = gridEntryFor(run.seed, f.id, s.gridWorld)!;
out.samples.push({ tick: s.run.state.clock.ticks, sameObject: true, cells: prev.field.grid.cells, n0: prev.field.layers.nitrogenKgHa[0], checksum: prev.checksum });
for (let i = 0; i < 6; i += 1) {
  await invokeTool(s, 'end_phase', {});
  const cur = gridEntryFor(run.seed, f.id, s.gridWorld)!;
  out.samples.push({ tick: s.run.state.clock.ticks, sameObject: cur === prev, cells: cur.field.grid.cells, n0: cur.field.layers.nitrogenKgHa[0], checksum: cur.checksum, fieldSoilN: (s.run.state.fields[0] as any).soil.nitrogenKgHa });
  prev = cur;
}
console.log(JSON.stringify(out, null, 2));
