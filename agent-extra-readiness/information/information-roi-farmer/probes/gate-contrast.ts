/** Seed-1 A/B: a paid scouting visit alone cannot gate spray; the free scout can. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const FIELD = 'F-001';

async function run(kind: 'paid_visit_only' | 'free_scout_only') {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  if (kind === 'paid_visit_only') {
    await invokeTool(session, 'buy_sensor', { sensor_id: 'rain_gauge', field_id: FIELD });
    await invokeTool(session, 'subscribe', { subscription_id: 'agronomy_service' });
  }
  await invokeTool(session, 'plant_field', {
    field_id: FIELD, crop: 'corn', seed_units: 80,
    machine_id: 'utility_tractor_75', operatorId: 'W-owner', frostOverride: true,
  });
  for (let d = 1; d < 146; d += 1) await invokeTool(session, 'advance_one_day', {});
  const scout = kind === 'paid_visit_only'
    ? await invokeTool(session, 'scout_field_visit', { field_id: FIELD, focus: 'pest' })
    : await invokeTool(session, 'scout_field', { field_id: FIELD });
  const hist = (session.run.state.fields[0].scoutingHistory ?? [])[0] as Record<string, unknown> | undefined;
  const spray = await invokeTool(session, 'spray_field', {
    field_id: FIELD, product_id: 'herbicide-broadleaf', rate_l_ac: 1.5,
    machine_id: 'sprayer_pull_60ft', operatorId: 'W-owner',
  });
  return {
    kind,
    scoutOk: scout.ok,
    scoutDataKeys: scout.ok ? Object.keys(scout.data as object).sort() : [],
    historyKeys: hist ? Object.keys(hist).sort() : [],
    historyPressure: hist?.['pressure'] ?? null,
    historyTreatment: (hist?.['treatment'] as { treat?: boolean } | undefined)?.treat ?? null,
    sprayCode: spray.code,
    sprayBlockedByThreshold: spray.code === 'BELOW_ACTION_THRESHOLD',
  };
}

console.log(JSON.stringify({ seed: SEED, day: 146, paidVisitOnly: await run('paid_visit_only'), freeScoutOnly: await run('free_scout_only') }, null, 2));
