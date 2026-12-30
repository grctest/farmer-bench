/**
 * Fixed-seed (seed 1) full-season dispatcher A/B on the whole-field path.
 *
 * The default seed-1 field F-001 carries two management zones; much of the
 * crop/scouting live path reads `field.cropStand` and is therefore bypassed
 * (see probe-10). This probe strips the management-zone array from the field
 * (same seed, same catalog) so the documented whole-field decision chain runs:
 *
 *   baseline : no paid information; spray attempt is refused by the scouting gate
 *   paid     : buys soil sensor, agronomy subscription, strip trial and a weed
 *              scouting visit; the scouting treatment unlocks a spray work order
 *
 * Both arms warm-start the clock at day 100 (the planting window) so the
 * 265-day crop season still runs through the dispatcher; only the first 99
 * idle winter days are skipped.
 *
 * Run: bun probe-09-wholefield-season-ab.seed1.ts baseline|paid
 */
import { createRun, navSnapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { scoreFarmRun } from '../../../../../src/farmbench/engine/scoring.ts';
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
const wholeFieldState = {
  ...base,
  clock: { yearIndex: 0, day: 100, phase: 'morning', ticks: 396 },
  fields: base.fields.map((f: any) => {
    const { zones, ...rest } = f;
    return rest;
  }),
};
const session = createSession({ ...run, state: wholeFieldState });
const openingState = session.run.state;

function clock() {
  return session.run.state.clock;
}
function log(label: string, value: unknown) {
  events.push({ label, ...(value as Record<string, unknown>) });
  console.error(`[${arm}] ${label} ${JSON.stringify(value)}`);
}
async function call(name: string, args?: unknown) {
  return await invokeTool(session, name, args);
}
async function clearReflection() {
  if (session.reflectionPhase) await call('end_day');
}
async function advanceOneDay() {
  const day = clock().day;
  let guard = 0;
  while (clock().day === day && guard++ < 20) {
    await clearReflection();
    await call('end_phase');
  }
  await clearReflection();
}
async function advanceToDay(target: number) {
  let guard = 0;
  while (clock().day < target && guard++ < 60) {
    await clearReflection();
    const c = clock();
    const remaining = target - c.day;
    if (remaining <= 0) break;
    const wake = Math.min(30, remaining);
    if (wake <= 1) await call('end_phase');
    else await call('end_phase', { wake_in_days: wake, interrupt: 'none' });
  }
  await clearReflection();
}
async function unlayIfNeeded(machineId: string) {
  const m = session.run.state.machinery.machines.find(
    (x: any) => x.machineId === machineId,
  );
  if (m?.laidUp === true) {
    const r = await call('unlay_machine', { machineId });
    log('unlay_machine', { machineId, code: r.code, costCents: r.data?.costCents ?? null });
  }
}
const fieldState = () => session.run.state.fields.find((f: any) => f.id === fieldId);
const fieldId = 'F-001';

const field = openingState.fields[0]!;
const crop = run.catalog.crops.crops.find((c: any) => c.id === 'corn_early')!;
const seedRate = crop.planting.seed_rates[0]!;
const needUnits = Math.ceil(seedRate.quantity * field.acres);
const plantPower = run.state.machinery.machines.find((m: any) => {
  const eq = run.catalog.equipment.machines.find((e: any) => e.id === m.equipmentId);
  return eq?.mount === 'self_propelled' && (eq.capabilities as string[]).includes('transport_machine');
})!;
const plantImplement = run.state.machinery.machines.find((m: any) => {
  const eq = run.catalog.equipment.machines.find((e: any) => e.id === m.equipmentId);
  return eq?.mount === 'tractor' && (eq.capabilities as string[]).includes('plant');
})!;
const combine = run.state.machinery.machines.find((m: any) => {
  const eq = run.catalog.equipment.machines.find((e: any) => e.id === m.equipmentId);
  return eq?.mount === 'self_propelled' && (eq.capabilities as string[]).includes('harvest');
})!;
const cornHeader = run.catalog.equipment.machines.find(
  (e: any) => e.kind === 'header' && (e.capabilities as string[]).includes('harvest') && (e.crop_scope as string[]).includes('corn_early'),
);

log('setup', {
  warmStart: 'day 100',
  zonesRemoved: true,
  fieldId,
  acres: field.acres,
  needUnits,
  plantPower: plantPower.machineId,
  plantImplement: plantImplement.machineId,
  combine: combine.machineId,
  cornHeader: cornHeader?.id ?? null,
});

// ---------- buy seed and receive ----------
const seedOrder = await call('order_input', { product: 'seed-corn_early', quantity: Math.ceil(needUnits / 0.9) });
log('order_seed', { code: seedOrder.code, quantity: seedOrder.data?.quantity ?? null });
await advanceToDay(clock().day + 2);
const onHand = () =>
  session.run.state.inventory
    .filter((l: any) => l.productId === 'seed-corn_early')
    .reduce((t: number, l: any) => t + l.quantity, 0);
log('seed_ready', { day: clock().day, onHand: onHand(), needUnits });

// ---------- configure and plant ----------
await unlayIfNeeded(plantPower.machineId);
await unlayIfNeeded(plantImplement.machineId);
const cfg = await call('configure_machine', {
  machineId: plantPower.machineId,
  attachmentId: plantImplement.machineId,
  operation: 'plant',
});
log('configure_planter', { code: cfg.code });

let planted = false;
for (let attempt = 0; attempt < 20 && !planted; attempt++) {
  await clearReflection();
  const p = await call('plant_field', {
    field_id: fieldId,
    crop: 'corn_early',
    seed_units: needUnits,
    machine_id: plantPower.machineId,
    attachmentId: plantImplement.machineId,
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  log('plant_field', { attempt, day: clock().day, code: p.code, data: p.code === 'OK' ? undefined : p.data });
  if (p.code === 'OK') planted = true;
  else if (p.code === 'COLD_SEEDBED_ZERO_YIELD' || p.code === 'SMOKE_RESTRICTED' || p.code === 'LIGHTNING_WINDOW' || p.code === 'FROST_RISK') {
    await advanceToDay(clock().day + (p.code === 'COLD_SEEDBED_ZERO_YIELD' ? 5 : 1));
  } else if (p.code === 'PHASE_NOT_ALLOWED') {
    await clearReflection();
    await advanceOneDay();
  } else {
    break;
  }
}
if (!planted) log('plant_aborted', { clock: clock() });

// wait for the stand to establish
let standReady = false;
for (let i = 0; i < 10 && planted; i++) {
  if (fieldState()?.cropStand !== undefined) {
    standReady = true;
    break;
  }
  await advanceOneDay();
}
log('stand_ready', { day: clock().day, standReady, stage: fieldState()?.cropStand?.stage ?? null });

// ---------- paid purchases + decision ----------
let sprayBooked = false;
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

    const scout = await call('scout_field_visit', { fieldId, focus: 'weed' });
    const entry = fieldState()?.scoutingHistory?.[0] ?? null;
    log('scout_field_visit_weed', {
      code: scout.code,
      values: scout.data?.record?.observation?.values ?? null,
      precision: scout.data?.record?.observation?.precision ?? null,
      treatment: entry?.treatment ?? null,
    });

    for (let attempt = 0; attempt < 10 && !sprayBooked; attempt++) {
      await clearReflection();
      const sp = await call('spray_field', {
        field_id: fieldId,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1.2,
        machine_id: 'row_crop_tractor_150',
        attachmentId: 'sprayer_pull_60ft',
        operator: 'W-owner',
      });
      log('spray_field', { attempt, day: clock().day, code: sp.code, data: sp.data });
      if (sp.code === 'OK' || sp.code === 'QUEUED') {
        sprayBooked = true;
      } else if (sp.code === 'BELOW_ACTION_THRESHOLD' || sp.code === 'ENABLING_TOOL_REQUIRED' || sp.code === 'RESISTANCE_LIMIT' || sp.code === 'LABEL_VIOLATION' || sp.code === 'DUPLICATE_SPRAY') {
        break;
      } else {
        await advanceToDay(clock().day + 1);
      }
    }
    log('spray_decision', { sprayBooked });
  } else {
    const sp = await call('spray_field', {
      field_id: fieldId,
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1.2,
      machine_id: 'row_crop_tractor_150',
      attachmentId: 'sprayer_pull_60ft',
      operator: 'W-owner',
    });
    log('baseline_spray_attempt', { code: sp.code, data: sp.data });
  }
}

// ---------- grow to maturity ----------
let maturity = false;
for (let i = 0; i < 40; i++) {
  await clearReflection();
  const stage = fieldState()?.cropStand?.stage ?? null;
  log('crop_stage', { day: clock().day, stage });
  if (stage === 'mature' || stage === 'failed') {
    maturity = stage === 'mature';
    break;
  }
  const c = clock();
  if (c.day >= 360) break;
  const step = c.day < 170 ? 30 : 7;
  await advanceToDay(Math.min(360, c.day + step));
}

// ---------- harvest ----------
let harvested = false;
if (maturity) {
  await unlayIfNeeded(combine.machineId);
  if (cornHeader) await unlayIfNeeded(cornHeader.id);
  if (cornHeader) {
    const cfgHeader = await call('configure_machine', {
      machineId: combine.machineId,
      headerId: cornHeader.id,
      operation: 'harvest',
    });
    log('configure_harvest', { code: cfgHeader.code });
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    await clearReflection();
    const h = await call('harvest_field', {
      field_id: fieldId,
      machine_id: combine.machineId,
      ...(cornHeader ? { headerId: cornHeader.id } : {}),
      operatorId: 'W-owner',
      trafficOverride: true,
    });
    log('harvest_field', { attempt, day: clock().day, code: h.code, data: h.code === 'OK' ? undefined : h.data });
    if (h.code === 'OK') {
      harvested = true;
      break;
    }
    await advanceToDay(clock().day + 2);
  }
}

if (harvested) {
  await advanceToDay(clock().day + 3);
  const lot = session.run.state.inventory.find(
    (l: any) => l.productId === 'corn_early' && l.harvestReport !== undefined,
  );
  log('harvest_lot', lot === undefined ? { found: false } : {
    found: true,
    id: lot.id,
    quantity: lot.quantity,
    unit: lot.unit,
    moisturePct: lot.moisturePct ?? null,
    harvestYieldPerAcre: lot.harvestReport?.harvestedYieldPerAcre ?? null,
    grade: lot.grade ?? null,
  });
  if (lot !== undefined) {
    await clearReflection();
    const dry = await call('manage_storage', {
      action: 'dry_batch',
      lotId: lot.id,
      targetMoisturePct: 15,
    });
    log('dry_batch', { code: dry.code });
    await advanceToDay(clock().day + 2);
    const sale = await call('sell_spot', {
      lotId: lot.id,
      crop: 'corn_early',
      quantity: lot.quantity,
      scheduleHaul: true,
    });
    log('sell_spot', { code: sale.code, totalCents: sale.data?.totalCents ?? null, quantity: sale.data?.quantity ?? null });
  }
}

// ---------- close the year ----------
if (clock().day < 365) await advanceToDay(365);
if (clock().day === 365) {
  await clearReflection();
  await call('end_phase');
  await clearReflection();
}

const finalState = session.run.state;
const nav = navSnapshot(session.run);
const score = scoreFarmRun(openingState, finalState);
out.settlement = {
  finalClock: clock(),
  cashCents: finalState.finance.cashCents,
  openingCashCents: openingState.finance.cashCents,
  navCents: nav.navCents,
  scoreTerminal: score.terminal,
  sensors: finalState.sensors?.length ?? 0,
  subscriptions: finalState.extendedSystems?.infoNetwork?.subscriptionRecords?.length ?? 0,
  scoutingRecords: finalState.extendedSystems?.infoNetwork?.scoutingHistory?.reduce((t: number, h: any) => t + h.records.length, 0) ?? 0,
  stripTrials: finalState.stripTrials ?? [],
  workOrders: finalState.workOrders.map((w: any) => ({ id: w.id, operation: w.operation, status: w.status })),
  cropLots: finalState.inventory
    .filter((l: any) => l.productId === 'corn_early')
    .map((l: any) => ({
      id: l.id,
      quantity: l.quantity,
      unit: l.unit,
      moisturePct: l.moisturePct ?? null,
      harvestedYieldPerAcre: l.harvestReport?.harvestedYieldPerAcre ?? null,
      grade: l.grade ?? null,
    })),
  fieldScouting: finalState.fields[0]?.scoutingHistory ?? null,
};
console.log(JSON.stringify(out, null, 2));
