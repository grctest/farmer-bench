import { createRun } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/runner/dispatcher.ts';
import { advanceSessionPhase } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/runner/phase-advance.ts';
import { buildObservation } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/observe.ts';
import { lastGridTickStats } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/spatial/grid-tick.ts';
import { computeNav } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/scoring.ts';
import { zoneCropValues } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/realism/zone-nav.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
let run: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 as const } });
const f0: any = run.state.fields[0];
const uneven = [
  { ...f0.zones[0], id: 'Z-SMALL', acres: 4 },
  { ...f0.zones[0], id: 'Z-LARGE', acres: 36 },
];
run = { ...run, state: { ...run.state, fields: run.state.fields.map((f: any) => f.id === f0.id ? { ...f, zones: uneven, zoneSoils: { 'Z-SMALL': f.zoneSoils?.['Z-01'], 'Z-LARGE': f.zoneSoils?.['Z-01'] } } : f) } };
const sess: any = createSession(run);
sess.run = run;

for (const zoneId of ['Z-SMALL', 'Z-LARGE']) {
  const res: any = await invokeTool(sess, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 1340400, zoneId, zoneAcres: zoneId === 'Z-SMALL' ? 4 : 36 });
  L('PLANT', zoneId, res?.status ?? res?.ok, res?.code, 'id', res?.data?.id, 'wostatus', res?.data?.status);
  run = sess.run;
}
L('WO list', JSON.stringify(run.state.workOrders.map((w: any) => ({ id: w.id, status: w.status, zone: w.zoneId, acres: w.acres }))));

const nightStats: any[] = [];
let obsQDayMentions = 0, obsCalls = 0;
let zoneStandFirst: any = null;
for (let i = 0; i < 1460; i++) {
  run = advanceSessionPhase(sess, run, 'end_phase');
  const stats = lastGridTickStats().filter((s: any) => s.fieldId === 'F-001' && s.phase === 'night');
  for (const s of stats) nightStats.push({ tick: i, fieldQDay: s.fieldQDay, byZone: s.qDayByZone, closed: s.dirtyClosed });
  const zstands = run.state.fields[0].zones.map((z: any) => ({ id: z.id, stage: z.cropStand?.stage, q: z.cropStand?.cumulativeQuality }));
  if (i < 200 && zstands.some((z: any) => z.stage !== undefined) && zoneStandFirst === null) zoneStandFirst = { tick: i, zstands };
  if (i % 120 === 0) {
    obsCalls++;
    const o: any = buildObservation(run.state, {});
    if (JSON.stringify(o).includes('qDay') || JSON.stringify(o).includes('fieldQDay')) obsQDayMentions++;
  }
}
L('YEAR clock', JSON.stringify(run.state.clock));
L('NIGHT STATS count', nightStats.length, 'nonzeroClosed', nightStats.filter(s => s.closed > 0).length);
L('NIGHT STATS first3', JSON.stringify(nightStats.slice(0, 3)));
L('NIGHT STATS last3', JSON.stringify(nightStats.slice(-3)));
L('FIELD QDAY sample distinct', [...new Set(nightStats.map(s => s.fieldQDay))].slice(0, 15).join(','));
L('ZONE QDAY sample', JSON.stringify(nightStats.slice(0, 4).map(s => s.byZone)));
L('ZONE STAND first appearance', JSON.stringify(zoneStandFirst));
L('FINAL zone stands', JSON.stringify(run.state.fields[0].zones.map((z: any) => ({ id: z.id, acres: z.acres, stage: z.cropStand?.stage, q: z.cropStand?.cumulativeQuality }))));
L('FINAL zoneCropValues', JSON.stringify(zoneCropValues(run.state, run.state.fields[0])));
L('OBS qDay mentions', obsQDayMentions, 'of', obsCalls);
L('NAV final', computeNav(run.state).total);
L('WO final', JSON.stringify(run.state.workOrders.map((w: any) => ({ id: w.id, status: w.status, zone: w.zoneId })).slice(0, 6)));
