import { createRun } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/runner/dispatcher.ts';
import { advanceSessionPhase } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/runner/phase-advance.ts';
import { zoneCropValues } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/realism/zone-nav.ts';
import { computeNav } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/scoring.ts';
import { applyGridTickToState, createGridWorld, lastGridTickStats } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/spatial/grid-tick.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
let run: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 as const } });
const f0: any = run.state.fields[0];
run = { ...run, state: { ...run.state, fields: run.state.fields.map((f: any) => f.id === f0.id ? {
  ...f,
  zones: [{ ...f0.zones[0], id: 'Z-SMALL', acres: 4 }, { ...f0.zones[0], id: 'Z-LARGE', acres: 36 }],
  zoneSoils: { 'Z-SMALL': f.zoneSoils?.['Z-01'], 'Z-LARGE': f.zoneSoils?.['Z-01'] },
} : f) } };
const sess: any = createSession(run); sess.run = run;
for (const zoneId of ['Z-SMALL', 'Z-LARGE']) {
  await invokeTool(sess, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 1340400, zoneId, zoneAcres: zoneId === 'Z-SMALL' ? 4 : 36 });
  run = sess.run;
}
for (let i = 0; i < 1460; i++) run = advanceSessionPhase(sess, run, 'end_phase');
const field = () => run.state.fields[0];
L('BEFORE zoneCropValues', JSON.stringify(zoneCropValues(run.state, field())));
L('BEFORE nav', computeNav(run.state).total);

const valuation = { kind: 'annual', referencePriceCentsPerUnit: 700, harvestCostCentsPerUnit: 50, expectedCutsPerYear: 1, standLifeYears: 1, establishmentCostCentsPerAcre: 0 };
const withVal = {
  ...run.state,
  fields: run.state.fields.map((f: any) => f.id === 'F-001' ? { ...f, zones: f.zones.map((z: any) => z.cropStand ? { ...z, cropStand: { ...z.cropStand, valuation } } : z) } : f),
};
L('AFTER valuation zoneCropValues', JSON.stringify(zoneCropValues(withVal, withVal.fields[0])));
L('AFTER valuation nav', computeNav(withVal).total);

function navWithQ(smallQ: number, largeQ: number) {
  const s = {
    ...withVal,
    fields: withVal.fields.map((f: any) => f.id === 'F-001' ? { ...f, zones: f.zones.map((z: any) => z.cropStand ? { ...z, cropStand: { ...z.cropStand, cumulativeQuality: z.id === 'Z-SMALL' ? smallQ : largeQ } } : z) } : f),
  };
  return computeNav(s).total;
}
L('QUALITY small=1 large=0.5 nav', navWithQ(1, 0.5));
L('QUALITY small=0.5 large=1 nav', navWithQ(0.5, 1));
L('QUALITY small=1 large=1 nav', navWithQ(1, 1));

const nightClock: any = { yearIndex: 0, day: 10, phase: 'night', ticks: 39 };
const world = createGridWorld();
const withFieldStand = { ...run.state, fields: run.state.fields.map((f: any) => f.id === 'F-001' ? { ...f, cropStand: { ...f.zones[0].cropStand, stage: 'vegetative' } } : f) };
applyGridTickToState(withFieldStand, '1', nightClock, { world });
const st = lastGridTickStats().filter((s: any) => s.fieldId === 'F-001');
L('FORCED cropped-field night stats', JSON.stringify(st.map((s: any) => ({ phase: s.phase, fieldQDay: s.fieldQDay, byZone: s.qDayByZone, closed: s.dirtyClosed }))));
