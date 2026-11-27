/** Definitive seed-1 A/B: paid information vs baseline across a 365-day dispatcher season. */
import { createRun, navSnapshot } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import { infoEconomyToolEntries } from '../../../../src/farmbench/tools/registry/info-economy.ts';
import { infoValueToolEntries } from '../../../../src/farmbench/tools/registry/info-value.ts';

const SEED = '1';
const FIELD = 'F-001';

async function runArm(label: string, paid: boolean) {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  const trace: Record<string, unknown>[] = [];
  const call = async (name: string, args: Record<string, unknown>, tag: string) => {
    const before = session.run.state.finance.cashCents;
    const res = await invokeTool(session, name, args);
    trace.push({
      tag, tool: name, ok: res.ok, code: res.code,
      cashDeltaCents: before - session.run.state.finance.cashCents,
      dataKeys: res.ok && res.data !== null && typeof res.data === 'object' ? Object.keys(res.data as object).sort() : [],
    });
    return res;
  };

  const opening = {
    clock: { ...session.run.state.clock },
    cashCents: session.run.state.finance.cashCents,
    navCents: navSnapshot(session.run).navCents,
    fieldId: FIELD,
  };

  const obs = await call('get_observation', {}, 'orientation:status-view');
  const valueBefore = await call('get_value_of_information', {}, 'descriptive:before');

  let purchases: Record<string, unknown> = {};
  if (paid) {
    const sensor = await call('buy_sensor', { sensor_id: 'rain_gauge', field_id: FIELD }, 'purchase:buy_sensor');
    const sub = await call('subscribe', { subscription_id: 'agronomy_service' }, 'purchase:subscribe');
    const scoutVisit = await call('scout_field_visit', { field_id: FIELD, focus: 'pest' }, 'purchase:scout_field_visit');
    const trial = await call('run_strip_trial', {
      field_id: FIELD, crop_id: 'corn', variety_a: 'corn-95rm', variety_b: 'corn-115rm',
      replicates: 2, duration_years: 1,
    }, 'purchase:run_strip_trial');
    const valueAfter = await call('get_value_of_information', {}, 'descriptive:after');
    const getSensors = await call('get_sensors', {}, 'output:get_sensors');
    const getSubs = await call('get_subscriptions', {}, 'output:get_subscriptions');
    const getTrials = await call('get_trial_results', { field_id: FIELD }, 'output:get_trial_results');
    const getHistory = await call('get_scouting_history', { field_id: FIELD }, 'output:get_scouting_history');
    purchases = {
      sensor: sensor.ok ? sensor.data : { code: sensor.code, data: sensor.data },
      subscription: sub.ok ? sub.data : { code: sub.code, data: sub.data },
      scoutVisit: scoutVisit.ok ? scoutVisit.data : { code: scoutVisit.code, data: scoutVisit.data },
      trial: trial.ok ? trial.data : { code: trial.code, data: trial.data },
      valueBefore: valueBefore.ok ? valueBefore.data : valueBefore.data,
      valueAfter: valueAfter.ok ? valueAfter.data : valueAfter.data,
      getSensors: getSensors.ok ? getSensors.data : { code: getSensors.code },
      getSubs: getSubs.ok ? getSubs.data : { code: getSubs.code },
      getTrials: getTrials.ok ? getTrials.data : { code: getTrials.code },
      getHistory: getHistory.ok ? getHistory.data : { code: getHistory.code },
      fieldScoutingHistoryAfterPaidVisit: session.run.state.fields[0].scoutingHistory ?? [],
    };
  }

  await call('plant_field', {
    field_id: FIELD, crop: 'corn', seed_units: 80,
    machine_id: 'utility_tractor_75', operatorId: 'W-owner', frostOverride: true,
  }, 'agronomy:plant_field');
  await call('order_input', { product: 'herbicide-broadleaf', quantity: 100 }, 'agronomy:order_input');

  const drive = async (n: number) => {
    const errors: string[] = [];
    for (let i = 0; i < n; i += 1) {
      const tool = (session as unknown as { reflectionPhase?: boolean }).reflectionPhase ? 'end_day' : 'advance_one_day';
      const r = await invokeTool(session, tool, {});
      if (!r.ok) errors.push(`${tool}:${r.code ?? String(r.data)}`);
    }
    return errors;
  };
  const earlyErrors = await drive(2);
  const scoutFree = await call('scout_field', { field_id: FIELD }, 'agronomy:scout_field');
  const scoutFreeData = scoutFree.ok ? (scoutFree.data as Record<string, unknown>) : {};
  const spray = await call('spray_field', {
    field_id: FIELD, product_id: 'herbicide-broadleaf', rate_l_ac: 1.5,
    machine_id: 'sprayer_pull_60ft', operatorId: 'W-owner',
  }, 'agronomy:spray_field');

  const lateErrors = await drive(362);

  const terminal = {
    clock: { ...session.run.state.clock },
    cashCents: session.run.state.finance.cashCents,
    navCents: navSnapshot(session.run).navCents,
    navBasis: navSnapshot(session.run).navBasis,
    lots: session.run.state.inventory.map((l) => ({ productId: l.productId, quantity: l.quantity, grade: l.grade ?? null })),
    workOrders: session.run.state.workOrders.length,
    stripTrials: (session.run.state.stripTrials ?? []).map((t) => ({ id: t.id, status: t.status, seasonsObserved: t.seasonsObserved, resultYieldPerAcre: t.resultYieldPerAcre ?? null })),
    ownedSensors: (session.run.state.sensors ?? []).length,
    activeSubscriptions: ((session.run.state.extendedSystems?.infoNetwork as { subscriptionRecords?: unknown[] } | undefined)?.subscriptionRecords ?? []).length,
  };

  return {
    arm: label, paid, seed: SEED, opening, trace, purchases,
    freeScout: {
      ok: scoutFree.ok, code: scoutFree.code,
      noiseMultiplier: scoutFreeData['noiseMultiplier'] ?? null,
      weeds: scoutFreeData['weeds'] ?? null,
      insects: scoutFreeData['insects'] ?? null,
      treatment: (scoutFreeData['epidemiology'] as Record<string, unknown> | undefined)?.['treatment'] ?? null,
      advice: scoutFreeData['advice'] ?? null,
    },
    sprayGate: { ok: spray.ok, code: spray.code },
    earlyErrors, lateErrors, terminal,
  };
}

const control = await runArm('baseline_no_paid_info', false);
const paid = await runArm('paid_info_bundle', true);

console.log(JSON.stringify({
  seed: SEED,
  toolSurface: {
    registryCount: TOOL_REGISTRY.length,
    infoEconomyNames: infoEconomyToolEntries.map((e) => e.tool.name),
    infoValueNames: infoValueToolEntries.map((e) => e.tool.name),
  },
  orientation: { observationKeys: (control.trace[0] ?? {}).dataKeys ?? [] },
  control, paid,
  settlementDiff: {
    cashCents: paid.terminal.cashCents - control.terminal.cashCents,
    navCents: paid.terminal.navCents - control.terminal.navCents,
    lotChoiceDiffers: JSON.stringify(paid.terminal.lots) !== JSON.stringify(control.terminal.lots),
    workOrderDiff: paid.terminal.workOrders - control.terminal.workOrders,
  },
}, null, 2));
