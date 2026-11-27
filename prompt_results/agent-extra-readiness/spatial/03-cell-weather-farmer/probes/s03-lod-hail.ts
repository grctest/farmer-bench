import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { applyGridTickToState, createGridWorld, gridEntryFor, lastGridTickStats } from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';
import { decideLOD, enforceLOD, lodBriefingWarning } from '/workspace/farmer-bench/src/farmbench/engine/spatial/parallel/lod.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
const run = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 1 as const } });
const state: any = run.state;
const f: any = state.fields[0];
const clock: any = { ...state.clock, day: 100, phase: 'morning', ticks: 396 };
L('FIELD geometry', f.id, f.widthM, f.lengthM, 'cellM', f.gridRef?.cellM);

const loose = decideLOD({ base1mCells: Math.ceil(f.widthM) * Math.ceil(f.lengthM), layers: 27, requestedCellM: 1, maxGridMB: 256 });
L('LOD default cap', JSON.stringify(loose));
const tight = decideLOD({ base1mCells: Math.ceil(f.widthM) * Math.ceil(f.lengthM), layers: 27, requestedCellM: 1, maxGridMB: 0.0001 });
L('LOD tight cap warning', lodBriefingWarning(tight), 'enforceLOD.mustWarn', enforceLOD({ base1mCells: 10000, layers: 27, requestedCellM: 1, maxGridMB: 0.0001 }).mustWarn);

const lodWorld = createGridWorld();
const withTight = applyGridTickToState(state, '1', clock, { maxGridMB: 0.0001, world: lodWorld });
L('LOD notice emitted', withTight.notices.filter((n: any) => n.code === 'GRID_LOD_DOWNGRADE').map((n: any) => ({ code: n.code, msg: n.message.slice(0, 60) })), 'stats.lodDegraded', lastGridTickStats().map(s => s.lodDegraded));

function hailTick(active: boolean) {
  const world = createGridWorld();
  const events = active ? [{
    id: 'E-HAIL', eventId: 'hail', name: 'hail', day: 100, yearIndex: 0, phase: 'morning',
    startTick: 0, expiresAtTick: 1000, severity: 'high' as const, affectedSystems: ['agronomy'],
  }] : [];
  const s = { ...state, events, notices: [] } as any;
  applyGridTickToState(s, '1', clock, { world });
  const e = gridEntryFor('1', f.id, world);
  const physical = e ? Array.from(e.field.runningDayQ.physical).reduce((a, b) => a + b, 0) : -1;
  const q = e ? Array.from(e.field.runningDayQ.thermal).reduce((a, b) => a + b, 0) : -1;
  return { physical: Number(physical.toFixed(3)), thermalWeight: Number(q.toFixed(3)), moisture: e ? e.field.layers.moistureMm[0] : null };
}
L('LIVE TICK no hail', JSON.stringify(hailTick(false)));
L('LIVE TICK hail event', JSON.stringify(hailTick(true)));
