/** Snapshot-safe scan: where does the free scout's treatment decision differ with paid fidelity? */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const FIELD = 'F-001';

async function sample(day: number, paid: boolean) {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  if (paid) {
    await invokeTool(session, 'buy_sensor', { sensor_id: 'rain_gauge', field_id: FIELD });
    await invokeTool(session, 'subscribe', { subscription_id: 'agronomy_service' });
  }
  await invokeTool(session, 'plant_field', {
    field_id: FIELD, crop: 'corn', seed_units: 80,
    machine_id: 'utility_tractor_75', operatorId: 'W-owner', frostOverride: true,
  });
  for (let i = 1; i < day; i += 1) {
    const r = await invokeTool(session, 'advance_one_day', {});
    if (!r.ok) return { day, paid, error: r.code };
  }
  const scout = await invokeTool(session, 'scout_field', { field_id: FIELD });
  if (!scout.ok) return { day, paid, error: scout.code };
  const d = scout.data as Record<string, unknown>;
  const epi = d['epidemiology'] as { treatment?: { treat?: boolean; currentPressure?: number; economicThreshold?: number; netBenefitCentsPerAcre?: number } } | undefined;
  return {
    day, paid,
    nm: d['noiseMultiplier'],
    weeds: d['weeds'], insects: d['insects'], disease: d['disease'],
    treat: epi?.treatment?.treat,
    currentPressure: epi?.treatment?.currentPressure,
    economicThreshold: epi?.treatment?.economicThreshold,
    netBenefit: epi?.treatment?.netBenefitCentsPerAcre,
    advice: d['advice'],
    historyTreatment: ((session.run.state.fields[0].scoutingHistory ?? [])[0] as { treatment?: { treat: boolean } } | undefined)?.treatment?.treat ?? null,
  };
}

const rows: Record<string, unknown>[] = [];
for (let day = 1; day <= 200; day += 5) {
  try {
    const c = await sample(day, false);
    const p = await sample(day, true);
    const flip = c.treat !== p.treat;
    rows.push({ day, control: c, paid: p, flip });
    console.error(`d${day} ctrl nm=${c.nm} treat=${c.treat} cp=${c.currentPressure} | paid nm=${p.nm} treat=${p.treat} cp=${p.currentPressure} flip=${flip}`);
    if (flip) break;
  } catch (e) {
    console.error(`d${day} ERROR ${String(e).slice(0,120)}`);
    break;
  }
}
console.log(JSON.stringify({ seed: SEED, rows }, null, 2));
