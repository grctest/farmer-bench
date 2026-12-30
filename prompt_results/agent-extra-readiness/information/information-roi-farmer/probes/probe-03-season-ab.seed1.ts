/**
 * Fixed-seed (seed 1) full 365-day dispatcher season A/B for the
 * information-ROI farmer.
 *
 *   arm=baseline : no paid information; the only spray attempt is refused by
 *                  the scouting gate, so no spray is applied.
 *   arm=paid     : buys a soil sensor, an agronomy subscription, a paid
 *                  scouting visit and a corn strip trial; the scouting read
 *                  above the economic threshold drives a real spray work order.
 *
 * Both arms otherwise run the identical corn season on F-001 through the
 * public dispatcher: configure planter, order seed + herbicide, plant, harvest,
 * dry, sell, advance to close of year, then report cash / NAV / lot outcome.
 *
 * Run: bun probe-03-season-ab.seed1.ts baseline|paid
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
const session = createSession(run);
const openingState = session.run.state;

function clock() {
  return session.run.state.clock;
}
function log(label: string, value: unknown) {
  events.push({ label, ...(value as Record<string, unknown>) });
  console.error(`[${arm}] ${label} ${JSON.stringify(value)}`);
}
async function call(name: string, args?: unknown) {
  const r: any = await invokeTool(session, name, args);
  return r;
}

async function clearReflection() {
  if (session.reflectionPhase) {
    await call('end_day');
  }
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

async function advanceToDay(target: number) {
  let guard = 0;
  while (guard++ < 40) {
    await clearReflection();
    const c = clock();
    if (c.day >= target && c.yearIndex === 0) break;
    const remaining = target - c.day;
    if (remaining <= 0) break;
    const wake = Math.min(30, remaining);
    if (wake <= 1) {
      await call('end_phase');
    } else {
      await call('end_phase', { wake_in_days: wake, interrupt: 'none' });
    }
  }
  await clearReflection();
}

// ---------- Day 1: configure planter, order inputs ----------
const field = openingState.fields[0]!;
const fieldId = field.id;
const crop = run.catalog.crops.crops.find((c: any) => c.id === 'corn_early')!;
const seedRate = crop.planting.seed_rates[0]!;
const needUnits = seedRate.quantity * field.acres;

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
  fieldId,
  acres: field.acres,
  needUnits,
  plantPower: plantPower.machineId,
  plantImplement: plantImplement.machineId,
  combine: combine.machineId,
  cornHeader: cornHeader?.id ?? null,
});

const cfg = await call('configure_machine', {
  machineId: plantPower.machineId,
  attachmentId: plantImplement.machineId,
  operation: 'plant',
});
log('configure_planter', { code: cfg.code });

const seedOrder = await call('order_input', {
  product: 'seed-corn_early',
  quantity: needUnits,
});
log('order_seed', { code: seedOrder.code, quantity: seedOrder.data?.quantity ?? null, amountCents: seedOrder.data?.amountCents ?? null });

const chemOrder = await call('order_input', {
  product: 'herbicide-broadleaf',
  quantity: 60,
});
log('order_herbicide', { code: chemOrder.code, quantity: chemOrder.data?.quantity ?? null, amountCents: chemOrder.data?.amountCents ?? null });

// ---------- Paid arm: all four purchase tools on day 1 ----------
if (arm === 'paid') {
  const sensor = await call('buy_sensor', {
    sensorId: 'soil_moisture_probe',
    fieldId,
  });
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
  log('run_strip_trial', { code: trial.code, costCents: trial.data?.costCents ?? null, trialId: trial.data?.trial?.id ?? null });

  const voi = await call('get_value_of_information');
  log('get_value_of_information', {
    code: voi.code,
    summary: voi.data?.summary ?? null,
    sensors: voi.data?.sensors?.length ?? null,
    subscriptions: voi.data?.subscriptions?.length ?? null,
    trials: voi.data?.trialEstimates?.length ?? null,
  });
}

// ---------- Top up seed early so the planting window is not delayed ----------
const seedOnHand = () =>
  session.run.state.inventory
    .filter((l: any) => l.productId === 'seed-corn_early')
    .reduce((t: number, l: any) => t + l.quantity, 0);
await advanceToDay(5);
for (let k = 0; k < 6 && seedOnHand() < needUnits; k++) {
  const short = Math.ceil(needUnits - seedOnHand());
  const orderQty = Math.ceil(short / 0.9);
  const topUp = await call('order_input', { product: 'seed-corn_early', quantity: orderQty });
  log('topup_seed', { code: topUp.code, quantity: topUp.data?.quantity ?? null, short, orderQty, onHand: seedOnHand() });
  await advanceToDay(clock().day + 1);
}
log('seed_ready', { day: clock().day, onHand: seedOnHand(), needUnits });

// ---------- Advance to planting window ----------
await advanceToDay(100);
log('at_plant_window', { clock: clock() });
await unlayIfNeeded(plantPower.machineId);
await unlayIfNeeded(plantImplement.machineId);
const reconfigure = await call('configure_machine', {
  machineId: plantPower.machineId,
  attachmentId: plantImplement.machineId,
  operation: 'plant',
});
log('reconfigure_planter', { code: reconfigure.code });

// ---------- Plant ----------
let planted = false;
for (let attempt = 0; attempt < 30 && !planted; attempt++) {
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
  log('plant_field', {
    attempt,
    day: clock().day,
    code: p.code,
    soilTempC: p.data?.soilTempC ?? null,
    message: p.data?.message ?? p.data?.reason ?? null,
    data: p.code === 'OK' ? undefined : p.data,
  });
  if (p.code === 'OK') {
    planted = true;
  } else if (p.code === 'QUEUED') {
    // The work order exists; log its queued reason and let the scheduler try.
    const wo = session.run.state.workOrders.at(-1);
    log('plant_queued_state', {
      queuedReason: p.data?.queuedReason ?? null,
      workOrder: wo ? { id: wo.id, operation: wo.operation, status: wo.status, machineId: wo.machineId ?? null, operatorId: wo.operatorId ?? null, pausedReason: wo.pausedReason ?? null } : null,
    });
    await advanceToDay(clock().day + 1);
    const f2 = session.run.state.fields.find((x: any) => x.id === fieldId);
    log('plant_after_queue', { stage: f2?.cropStand?.stage ?? null, workOrders: session.run.state.workOrders.map((w: any) => ({ id: w.id, status: w.status })) });
    if (f2?.cropStand !== undefined) planted = true;
  } else if (p.code === 'INSUFFICIENT_INVENTORY') {
    const short = Math.max(1, Math.ceil(needUnits - seedOnHand()));
    const orderQty = Math.ceil(short / 0.9);
    const topUp = await call('order_input', { product: 'seed-corn_early', quantity: orderQty });
    log('topup_seed_inventory', { code: topUp.code, quantity: topUp.data?.quantity ?? null, short, orderQty, onHand: seedOnHand() });
    await advanceToDay(clock().day + 1);
  } else if (
    p.code === 'COLD_SEEDBED_ZERO_YIELD' ||
    p.code === 'SMOKE_RESTRICTED' ||
    p.code === 'LIGHTNING_WINDOW' ||
    p.code === 'FROST_RISK' ||
    p.code === 'PHASE_NOT_ALLOWED'
  ) {
    if (p.code === 'COLD_SEEDBED_ZERO_YIELD') {
      await advanceToDay(clock().day + 5);
    } else {
      await clearReflection();
      await call('end_phase');
      await advanceToDay(clock().day + 1);
    }
  } else {
    break;
  }
}
if (!planted) {
  log('plant_aborted', { clock: clock() });
}

// wait for the planting work order to complete and a crop stand to exist
let standReady = false;
if (planted) {
  for (let i = 0; i < 10; i++) {
    const f = session.run.state.fields.find((x: any) => x.id === fieldId);
    if (f?.cropStand !== undefined) {
      standReady = true;
      break;
    }
    await advanceToDay(clock().day + 1);
  }
  log('stand_ready', {
    day: clock().day,
    standReady,
    stage: session.run.state.fields.find((x: any) => x.id === fieldId)?.cropStand?.stage ?? null,
  });
}

// ---------- Decision: scouting read → spray work order ----------
if (standReady) {
  if (arm === 'paid') {
    const ppe = await call('buy_ppe', { ppeId: 'applicator_respirator', quantity: 1 });
    log('buy_ppe', { code: ppe.code, costCents: ppe.data?.costCents ?? null });
    const scout = await call('scout_field_visit', { fieldId, focus: 'weed' });
    const treatment = scout.data?.record?.treatment ?? null;
    log('scout_field_visit_weed', {
      code: scout.code,
      values: scout.data?.record?.observation?.values ?? null,
      precision: scout.data?.record?.observation?.precision ?? null,
      treatment,
    });

    const nutrient = await call('scout_field_visit', { fieldId, focus: 'nutrient' });
    log('scout_field_visit_nutrient', {
      code: nutrient.code,
      values: nutrient.data?.record?.observation?.values ?? null,
    });

    let sprayed = false;
    for (let attempt = 0; attempt < 12 && !sprayed; attempt++) {
      await clearReflection();
      const sp = await call('spray_field', {
        field_id: fieldId,
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1.2,
        machine_id: 'row_crop_tractor_150',
        attachmentId: 'sprayer_pull_60ft',
        operator: 'W-owner',
      });
      log('spray_field', {
        attempt,
        day: clock().day,
        code: sp.code,
        data: sp.data,
      });
      if (sp.code === 'OK' || sp.code === 'QUEUED') {
        sprayed = true;
      } else if (sp.code === 'BELOW_ACTION_THRESHOLD' || sp.code === 'ENABLING_TOOL_REQUIRED' || sp.code === 'RESISTANCE_LIMIT' || sp.code === 'LABEL_VIOLATION' || sp.code === 'DUPLICATE_SPRAY') {
        break;
      } else {
        // wind/drift gate: try the next day
        await advanceToDay(clock().day + 1);
      }
    }
    log('spray_decision', { sprayed });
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

// ---------- Advance to maturity ----------
let maturity = false;
for (let i = 0; i < 40; i++) {
  await clearReflection();
  const f = session.run.state.fields.find((x: any) => x.id === fieldId);
  const stage = f?.cropStand?.stage ?? null;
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

// ---------- Harvest ----------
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
    log('harvest_field', { attempt, day: clock().day, code: h.code, detail: h.data?.reason ?? null });
    if (h.code === 'OK') {
      harvested = true;
      break;
    }
    await advanceToDay(clock().day + 2);
  }
}

// wait for harvest order + dry + sell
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
    log('sell_spot', { code: sale.code, quantity: sale.data?.quantity ?? null, totalCents: sale.data?.totalCents ?? null });
  }
}

// ---------- Close the crop year ----------
if (clock().day < 365) {
  await advanceToDay(365);
}
// one more sleep to cross the year boundary and trigger year-boundary settlement
await clearReflection();
if (clock().day === 365) {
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
  scoutingRecords:
    finalState.extendedSystems?.infoNetwork?.scoutingHistory?.reduce(
      (t: number, h: any) => t + h.records.length,
      0,
    ) ?? 0,
  stripTrials: finalState.stripTrials ?? [],
  workOrders: finalState.workOrders.map((w: any) => ({
    id: w.id,
    operation: w.operation,
    status: w.status,
  })),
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
