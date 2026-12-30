/**
 * Fixed-seed (seed 1) short-window dispatcher A/B on the whole-field path.
 *
 * Full 365-day dispatcher seasons cost ~10s+ per simulated day in this
 * environment, so this probe runs the decision window: day 100 plant ->
 * scout -> spray -> 12 days of settlement observation. Both arms share the
 * identical whole-field season and warm-start; the paid arm buys the four
 * information products and acts on the scouting read.
 *
 * Run: bun probe-11-short-window-ab.seed1.ts baseline|paid
 */
import { createRun, navSnapshot } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const arm = process.argv[2] === 'paid' ? 'paid' : 'baseline';
const out: Record<string, unknown> = { seed, arm, events: [] as unknown[] };
const events = out.events as unknown[];

const run = await createRun({ seed });
const base = run.state;
const state = {
  ...base,
  clock: { yearIndex: 0, day: 100, phase: 'morning', ticks: 396 },
  fields: base.fields.map((f: any) => {
    const { zones, ...rest } = f;
    return rest;
  }),
};
const session = createSession({ ...run, state });
const openingNav = navSnapshot(session.run).navCents;
const openingCash = session.run.state.finance.cashCents;

const clock = () => session.run.state.clock;
function log(label: string, value: unknown) {
  events.push({ label, ...(value as Record<string, unknown>) });
  console.error(`[${arm}] ${label} ${JSON.stringify(value)}`);
}
const call = (name: string, args?: unknown) => invokeTool(session, name, args);
async function clearReflection() {
  if (session.reflectionPhase) await call('end_day');
}
async function advanceToDay(target: number) {
  let guard = 0;
  while (clock().day < target && guard++ < 40) {
    await clearReflection();
    const rem = target - clock().day;
    if (rem <= 0) break;
    if (rem <= 1) await call('end_phase');
    else await call('end_phase', { wake_in_days: Math.min(30, rem), interrupt: 'none' });
  }
  await clearReflection();
}
const fieldState = () => session.run.state.fields.find((f: any) => f.id === 'F-001');
const fieldId = 'F-001';
const field = base.fields[0]!;
const crop = run.catalog.crops.crops.find((c: any) => c.id === 'corn_early')!;
const need = Math.ceil(crop.planting.seed_rates[0]!.quantity * field.acres);

await call('order_input', { product: 'seed-corn_early', quantity: Math.ceil(need / 0.9) });
await call('order_input', { product: 'herbicide-broadleaf', quantity: 60 });
await advanceToDay(clock().day + 2);
await clearReflection();
const cfg = await call('configure_machine', {
  machineId: 'utility_tractor_75',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
log('setup', { need, configCode: cfg.code, day: clock().day });

let planted = false;
for (let i = 0; i < 15 && !planted; i++) {
  await clearReflection();
  const p: any = await call('plant_field', {
    field_id: fieldId,
    crop: 'corn_early',
    seed_units: need,
    machine_id: 'utility_tractor_75',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  log('plant_field', { attempt: i, day: clock().day, code: p.code });
  if (p.code === 'OK') planted = true;
  else if (p.code === 'SMOKE_RESTRICTED' || p.code === 'COLD_SEEDBED_ZERO_YIELD' || p.code === 'LIGHTNING_WINDOW' || p.code === 'FROST_RISK') {
    await advanceToDay(clock().day + 1);
  } else break;
}
if (!planted) {
  log('plant_aborted', { day: clock().day });
}

let standReady = false;
for (let i = 0; i < 10 && planted; i++) {
  if (fieldState()?.cropStand !== undefined) {
    standReady = true;
    break;
  }
  await advanceToDay(clock().day + 1);
}
log('stand_ready', { day: clock().day, standReady, stage: fieldState()?.cropStand?.stage ?? null });

// ---------- decision window ----------
if (standReady) {
  if (arm === 'paid') {
    const sensor = await call('buy_sensor', { sensorId: 'soil_moisture_probe', fieldId });
    log('buy_sensor', { code: sensor.code, costCents: sensor.data?.costCents ?? null });
    const sub = await call('subscribe', { subscriptionId: 'agronomy_service' });
    log('subscribe', { code: sub.code, costCents: sub.data?.costCents ?? null });
    const trial = await call('run_strip_trial', {
      fieldId,
      cropId: 'corn',
      varietyA: 'corn_early_95rm',
      varietyB: 'corn_full_110rm',
      durationYears: 1,
      replicates: 2,
    });
    log('run_strip_trial', { code: trial.code, costCents: trial.data?.costCents ?? null });
    const ppe = await call('buy_ppe', { ppeId: 'applicator_respirator', quantity: 1 });
    log('buy_ppe', { code: ppe.code, costCents: ppe.data?.costCents ?? null });

    const sprayCfg = await call('configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'sprayer_pull_60ft',
      operation: 'spray',
    });
    log('configure_sprayer', { code: sprayCfg.code, data: sprayCfg.data ?? null });

    const scout = await call('scout_field_visit', { fieldId, focus: 'weed' });
    const entry = fieldState()?.scoutingHistory?.[0] ?? null;
    log('scout_field_visit_weed', {
      code: scout.code,
      values: scout.data?.record?.observation?.values ?? null,
      treatment: entry?.treatment ?? null,
    });

    let sprayed = false;
    for (let attempt = 0; attempt < 12 && !sprayed; attempt++) {
      await clearReflection();
      const sp: any = await call('spray_field', {
        field_id: fieldId,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1.2,
        machine_id: 'row_crop_tractor_150',
        attachmentId: 'sprayer_pull_60ft',
        operator: 'W-owner',
      });
      log('spray_field', { attempt, day: clock().day, code: sp.code, data: sp.data });
      if (sp.code === 'OK' || sp.code === 'QUEUED') {
        sprayed = true;
      } else if (sp.code === 'BELOW_ACTION_THRESHOLD' || sp.code === 'ENABLING_TOOL_REQUIRED' || sp.code === 'RESISTANCE_LIMIT' || sp.code === 'LABEL_VIOLATION' || sp.code === 'DUPLICATE_SPRAY') {
        break;
      } else {
        await advanceToDay(clock().day + 1);
      }
    }
    log('spray_decision', { sprayed });
  } else {
    for (let attempt = 0; attempt < 12; attempt++) {
      await clearReflection();
      const sp: any = await call('spray_field', {
        field_id: fieldId,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1.2,
        machine_id: 'row_crop_tractor_150',
        attachmentId: 'sprayer_pull_60ft',
        operator: 'W-owner',
      });
      log('baseline_spray_attempt', { attempt, day: clock().day, code: sp.code, data: sp.data });
      if (sp.code === 'ENABLING_TOOL_REQUIRED' || sp.code === 'BELOW_ACTION_THRESHOLD' || sp.code === 'OK' || sp.code === 'QUEUED') break;
      await advanceToDay(clock().day + 1);
    }
  }
}

// ---------- settle 12 days of dispatch ----------
await advanceToDay(Math.min(365, clock().day + 12));

const finalState = session.run.state;
const nav = navSnapshot(session.run);
out.result = {
  clock: clock(),
  openingCashCents: openingCash,
  cashCents: finalState.finance.cashCents,
  cashDeltaCents: finalState.finance.cashCents - openingCash,
  openingNavCents: openingNav,
  navCents: nav.navCents,
  navDeltaCents: nav.navCents - openingNav,
  cropStage: fieldState()?.cropStand?.stage ?? null,
  workOrders: finalState.workOrders.map((w: any) => ({
    id: w.id,
    operation: w.operation,
    status: w.status,
    progressPct: w.progressPct,
    sprayer: w.effectData?.sprayerMachineId ?? null,
  })),
  scoutingHistory: fieldState()?.scoutingHistory ?? null,
  sensors: finalState.sensors?.length ?? 0,
  subscriptions: finalState.extendedSystems?.infoNetwork?.subscriptionRecords?.length ?? 0,
  stripTrials: finalState.stripTrials?.length ?? 0,
};
console.log(JSON.stringify(out, null, 2));
