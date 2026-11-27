/** Fixed-seed --seed 1 probe of the crop-pest economic-threshold → spray_field gate. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const fid = run.state.fields[0]!.id;

for (let i = 0; i < 96; i += 1) await invokeTool(session, 'advance_one_day', {});
const plant = await invokeTool(session, 'plant_field', {
  field_id: fid,
  crop: 'corn',
  seed_units: 200000,
  machine_id: 'utility_tractor_75',
  operatorId: 'W-owner',
});
for (let i = 0; i < 80; i += 1) {
  if (session.run.state.fields.find((f) => f.id === fid)?.cropStand !== undefined) break;
  await invokeTool(session, 'end_phase', {});
}

const scout = await invokeTool(session, 'scout_field', { field_id: fid });
const stored = { ...session.run.state.fields.find((f) => f.id === fid)!.scoutingHistory?.[0]?.treatment };
const spray = await invokeTool(session, 'spray_field', {
  field_id: fid,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'sprayer_pull_60ft',
  operatorId: 'W-owner',
});

// White-box gate check: force a below-threshold stored treatment on the field.
// This is test-harness setup only; the gate itself runs inside spray_field.
const fld = session.run.state.fields.find((f) => f.id === fid)!;
(fld.scoutingHistory as { treatment?: { treat: boolean } }[])[0]!.treatment = {
  ...fld.scoutingHistory![0]!.treatment!,
  treat: false,
};
const blocked = await invokeTool(session, 'spray_field', {
  field_id: fid,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'sprayer_pull_60ft',
  operatorId: 'W-owner',
});

console.log(JSON.stringify({
  seed: '1',
  plant: { ok: plant.ok, code: plant.code },
  scout: {
    ok: scout.ok,
    code: scout.code,
    data: scout.ok ? {
      weeds: (scout.data as Record<string, unknown>)['weeds'],
      insects: (scout.data as Record<string, unknown>)['insects'],
      disease: (scout.data as Record<string, unknown>)['disease'],
      advice: (scout.data as Record<string, unknown>)['advice'],
      epidemiology: (scout.data as Record<string, unknown>)['epidemiology'],
    } : null,
  },
  storedTreatment: stored,
  spray: { ok: spray.ok, code: spray.code, data: spray.data },
  blockedByBelowThreshold: { ok: blocked.ok, code: blocked.code, data: blocked.data },
}, null, 2));
