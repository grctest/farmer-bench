/** Seed-1 probe: does a scouting record with treatment=false gate a spray work order? */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const FIELD = 'F-001';

async function run(paidVisit: boolean) {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  if (paidVisit) {
    await invokeTool(session, 'buy_sensor', { sensor_id: 'rain_gauge', field_id: FIELD });
    await invokeTool(session, 'subscribe', { subscription_id: 'agronomy_service' });
  }
  await invokeTool(session, 'plant_field', {
    field_id: FIELD, crop: 'corn', seed_units: 80,
    machine_id: 'utility_tractor_75', operatorId: 'W-owner', frostOverride: true,
  });
  for (let d = 1; d < 146; d += 1) await invokeTool(session, 'advance_one_day', {});
  let paid = null;
  if (paidVisit) {
    paid = await invokeTool(session, 'scout_field_visit', { field_id: FIELD, focus: 'pest' });
  }
  const free = await invokeTool(session, 'scout_field', { field_id: FIELD });
  const hist = (session.run.state.fields[0].scoutingHistory ?? [])[0] as Record<string, unknown> | undefined;
  const spray = await invokeTool(session, 'spray_field', {
    field_id: FIELD, product_id: 'herbicide-broadleaf', rate_l_ac: 1.5,
    machine_id: 'sprayer_pull_60ft', operatorId: 'W-owner',
  });
  return {
    paidVisit,
    paidObservationTreatment: paid?.ok ? 'absent-from-observation' : (paid as { code?: string })?.code,
    freeTreatment: (hist?.['treatment'] as { treat?: boolean } | undefined)?.treat ?? null,
    historyEntryKeys: hist ? Object.keys(hist).sort() : [],
    sprayCode: spray.code,
    sprayOk: spray.ok,
    sprayData: spray.data,
  };
}

console.log(JSON.stringify({ seed: SEED, freeScoutOnly: await run(false), paidVisitThenFreeScout: await run(true) }, null, 2));
