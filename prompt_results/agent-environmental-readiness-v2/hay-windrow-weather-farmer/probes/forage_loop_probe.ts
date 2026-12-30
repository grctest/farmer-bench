/**
 * Fixed-seed (seed "1") dispatcher probe of the hay-windrow weather loop.
 *
 * The probe starts a seed-"1" run, then jumps the session clock forward to
 * day 155 morning so the forage cut lands in a warm seasonal drying window
 * (days 155-175). Every subsequent action is a public dispatcher tool call;
 * the clock jump is a probe-harness shortcut around months of empty winter
 * waiting, recorded explicitly in `harness.clockJump`.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { dailyWeather } from '../../../../src/farmbench/engine/weather.ts';

const SEED = '1';
const START_DAY = 155;
const run = await createRun({ seed: SEED });
const session = createSession(run);
const st = () => session.run.state;
const results: Record<string, unknown> = {};
const call = async (name: string, args: Record<string, unknown> = {}) => {
  const r = await invokeTool(session, name, args);
  return { code: r.code, data: r.data };
};

results.harness = {
  seed: SEED,
  clockJump: { fromDay: st().clock.day, toDay: START_DAY, phase: 'morning' },
};
(session.run as any).state = {
  ...st(),
  clock: {
    ...st().clock,
    day: START_DAY,
    phase: 'morning',
    ticks: (START_DAY - 1) * 4,
  },
};

// 1. Orientation before a cut.
const status0 = await call('manage_forage', { action: 'status' });
const obs0 = await call('get_observation', {});
results.orientation = {
  statusCode: status0.code,
  crops: (status0.data as any)?.bands?.crops,
  storage: (status0.data as any)?.bands?.storage,
  cutWindowInStatus: (status0.data as any)?.cutWindow ?? null,
  cutWindowInObservation: (obs0.data as any)?.v6?.forage?.cutWindow ?? null,
  budget: (status0.data as any)?.budget,
  budgetClosure: (status0.data as any)?.budgetClosure,
  alerts: (status0.data as any)?.alerts,
};

// 2. Establish a cuttable pasture stand.
const assign = await call('manage_pasture', { action: 'assign', fieldId: 'F-001', acres: 40 });
const pstatus = await call('manage_pasture', { action: 'status', fieldId: 'F-001' });
results.pasture = { assign: assign.code, status: pstatus.data };

// 3. Forged-label probe: moisturePct is accepted as an extra arg by the schema.
const forgedMow = await call('manage_forage', {
  action: 'schedule',
  operation: 'mow_forage',
  fieldId: 'F-001',
  cropId: 'cover_mix',
  acres: 40,
  storageId: 'barn',
  moisturePct: 12,
  qualityPct: 99,
});
results.forgedLabel = {
  code: forgedMow.code,
  data: forgedMow.data,
  cancelled: (forgedMow.data as any)?.id !== undefined
    ? (await call('cancel_work_order', { workOrderId: (forgedMow.data as any).id })).code
    : null,
};

// 4. Lease the mower and baler (starting kit lacks them); wait lead time.
const leaseMower = await call('lease_machine', { equipmentId: 'forage_cutter' });
const leaseBaler = await call('lease_machine', { equipmentId: 'baler_hay_equipment' });
for (let i = 0; i < 7; i++) await call('advance_one_day');
const mowerId = st().machinery.machines.find((m: any) => m.equipmentId === 'forage_cutter')?.machineId;
const balerId = st().machinery.machines.find((m: any) => m.equipmentId === 'baler_hay_equipment')?.machineId;
results.lease = {
  mower: leaseMower.code,
  baler: leaseBaler.code,
  day: st().clock.day,
  mowerId,
  balerId,
};

// 5. Cut: retry while the work window is closed.
let mow: { code: string; data: unknown } = { code: 'NOT_TRIED', data: null };
let retries = 0;
while (retries < 10 && mow.code !== 'OK') {
  mow = await call('manage_forage', {
    action: 'schedule',
    operation: 'mow_forage',
    fieldId: 'F-001',
    cropId: 'cover_mix',
    acres: 40,
    storageId: 'barn',
  });
  if (mow.code !== 'OK') {
    retries++;
    await call('advance_one_day');
  }
}
const cutDay = st().clock.day;
const cutDayWeather = dailyWeather(SEED, cutDay);
const woId = (mow.data as any)?.id;
const refuelMower = await call('refuel', { machineId: 'utility_tractor_75', litres: 100 });
const unlayMower = await call('unlay_machine', { machineId: mowerId });
const unlayTractor = await call('unlay_machine', { machineId: 'utility_tractor_75' });
const configureMower = await call('configure_machine', {
  machineId: 'utility_tractor_75',
  attachmentId: 'forage_cutter',
  operation: 'mow_forage',
});
let activated = await call('activate_work_order', {
  workOrderId: woId,
  machineId: 'utility_tractor_75',
  operatorId: 'W-owner',
});
if (activated.code === 'MACHINE_LAID_UP') {
  await call('unlay_machine', { machineId: 'utility_tractor_75' });
  activated = await call('activate_work_order', {
    workOrderId: woId,
    machineId: 'utility_tractor_75',
    operatorId: 'W-owner',
  });
}
results.mow = {
  scheduleCode: mow.code,
  retries,
  cutDay,
  cutDayWeather: {
    tMaxC: cutDayWeather.tMaxC,
    tMinC: cutDayWeather.tMinC,
    relativeHumidityPct: cutDayWeather.relativeHumidityPct,
    precipMm: cutDayWeather.precipMm,
  },
  expectedCutMoisture: Math.round(
    Math.min(88, Math.max(55, 68 + (cutDayWeather.relativeHumidityPct - 70) * 0.25)),
  ),
  refuelMower: refuelMower.code,
  unlayMower: unlayMower.code,
  unlayTractor: unlayTractor.code,
  configureMower: configureMower.code,
  activateCode: activated.code,
  activateData: activated.data,
};
const mowProgress: unknown[] = [];
for (let i = 0; i < 4; i++) {
  await call('advance_one_day');
  const order = st().workOrders.find((o: any) => o.id === woId);
  const windrow = st().extendedSystems?.forage?.fields?.[0];
  mowProgress.push({ day: st().clock.day, orderStatus: order?.status, windrow });
  if (order?.status === 'complete') break;
}
results.mowProgress = mowProgress;
results.cutWindrow = st().extendedSystems?.forage?.fields?.[0] ?? null;

// 6. Night cure progression and a premature bale order.
const cureTrail: unknown[] = [];
for (let i = 0; i < 14; i++) {
  const w = st().extendedSystems?.forage?.fields?.[0];
  const today = dailyWeather(SEED, st().clock.day);
  cureTrail.push({
    day: st().clock.day,
    moisturePct: w?.moisturePct,
    status: w?.status,
    qualityPct: w?.qualityPct,
    rainHits: w?.rainHits,
    weather: { relHum: today.relativeHumidityPct, precip: today.precipMm, tMaxC: today.tMaxC, tMinC: today.tMinC },
  });
  if (w?.status === 'ready') break;
  if (i === 0) {
    const premature = await call('manage_forage', {
      action: 'schedule',
      operation: 'bale_forage',
      fieldId: 'F-001',
      acres: 40,
      storageId: 'barn',
    });
    results.baleWhileCuringSchedule = { code: premature.code, data: premature.data };
    const pId = (premature.data as any)?.id;
    if (pId !== undefined) {
      results.baleWhileCuringCancelled = (await call('cancel_work_order', { workOrderId: pId })).code;
    }
  }
  await call('advance_one_day');
}
let wFinal = st().extendedSystems?.forage?.fields?.[0];
for (let i = 0; i < 4 && wFinal?.status !== 'ready'; i++) {
  await call('advance_one_day');
  wFinal = st().extendedSystems?.forage?.fields?.[0];
}
results.cureTrail = cureTrail;
results.windrowAfterCure = wFinal;
results.statusAfterCure = (await call('manage_forage', { action: 'status' })).data;

// 7. Bale the ready windrow.
let bale: { code: string; data: unknown } = { code: 'NOT_TRIED', data: null };
let baleRetries = 0;
while (baleRetries < 10 && bale.code !== 'OK') {
  bale = await call('manage_forage', {
    action: 'schedule',
    operation: 'bale_forage',
    fieldId: 'F-001',
    acres: 40,
    storageId: 'barn',
  });
  if (bale.code !== 'OK') {
    baleRetries++;
    await call('advance_one_day');
  }
}
const baleWoId = (bale.data as any)?.id;
await call('refuel', { machineId: 'utility_tractor_75', litres: 100 });
await call('unlay_machine', { machineId: balerId });
await call('unlay_machine', { machineId: 'utility_tractor_75' });
const configureBaler = await call('configure_machine', { machineId: 'utility_tractor_75', attachmentId: 'baler_hay_equipment', operation: 'bale_forage' });
let activatedBale = await call('activate_work_order', {
  workOrderId: baleWoId,
  machineId: 'utility_tractor_75',
  operatorId: 'W-owner',
});
if (activatedBale.code === 'MACHINE_LAID_UP') {
  await call('unlay_machine', { machineId: 'utility_tractor_75' });
  activatedBale = await call('activate_work_order', {
    workOrderId: baleWoId,
    machineId: 'utility_tractor_75',
    operatorId: 'W-owner',
  });
}
const baleProgress: unknown[] = [];
for (let i = 0; i < 4; i++) {
  await call('advance_one_day');
  const order = st().workOrders.find((o: any) => o.id === baleWoId);
  const lots = st().extendedSystems?.forage?.lots ?? [];
  baleProgress.push({
    day: st().clock.day,
    orderStatus: order?.status,
    lots: lots.map((l: any) => ({
      id: l.id,
      inventoryLotId: l.inventoryLotId,
      quantityKg: l.quantityKg,
      moisturePct: l.moisturePct,
      qualityPct: l.qualityPct,
      combustionRiskPct: l.combustionRiskPct,
      valueCentsPerKg: l.valueCentsPerKg,
    })),
  });
  if (order?.status === 'complete' || lots.length > 0) break;
}
results.bale = {
  scheduleCode: bale.code,
  retries: baleRetries,
  configureBaler: configureBaler.code,
  activateCode: activatedBale.code,
  activateData: activatedBale.data,
  baleProgress,
};
results.hayInventory = st().inventory
  .filter((i: any) => i.productId === 'hay')
  .map((i: any) => ({
    id: i.id,
    productId: i.productId,
    quantity: i.quantity,
    unit: i.unit,
    valueCents: i.valueCents,
    grade: i.grade,
    storageQuality: i.storageQuality,
  }));

// 8. Night spoilage observation (two nights).
const lotsBefore = (st().extendedSystems?.forage?.lots ?? []).map((l: any) => [l.id, l.quantityKg, l.qualityPct]);
await call('advance_one_day');
await call('advance_one_day');
const lotsAfter = (st().extendedSystems?.forage?.lots ?? []).map((l: any) => [l.id, l.quantityKg, l.qualityPct]);
results.spoilageTwoNights = { lotsBefore, lotsAfter };

// 9. Outcome: sell part of the hay lot (caller price must be ignored).
const cashBefore = st().finance.cashCents;
const hayBefore = st().inventory.find((i: any) => i.productId === 'hay');
if (hayBefore !== undefined) {
  const sellQty = Math.min(1000, hayBefore.quantity);
  const sell = await call('sell_forage', {
    product: 'hay',
    quantityKg: sellQty,
    lotId: hayBefore.id,
    priceCentsPerKg: 1,
  });
  results.sale = {
    code: sell.code,
    data: sell.data,
    cashBefore,
    cashAfter: st().finance.cashCents,
    cashDelta: st().finance.cashCents - cashBefore,
    quantityKg: sellQty,
  };
} else {
  results.sale = { code: 'NO_HAY_LOT' };
}
results.statusAfterSale = (await call('manage_forage', { action: 'status' })).data;

// 10. Feed budget closure and alerts.
const budget = await call('manage_forage', { action: 'budget', targetHeadDays: 2, note: 'probe' });
results.budget = { code: budget.code, data: budget.data };

// 11. Year-end forecast boundary on the public status tool (synthetic day clock).
const savedClock = st().clock;
(session.run as any).state = {
  ...st(),
  clock: { ...st().clock, day: 364, phase: 'morning', ticks: (364 - 1) * 4 },
};
try {
  const late = await call('manage_forage', { action: 'status' });
  results.yearEndStatus = { code: late.code, data: late.data, threw: false };
} catch (error) {
  results.yearEndStatus = { threw: true, error: String(error) };
}
(session.run as any).state = { ...st(), clock: savedClock };

console.log(JSON.stringify(results, null, 2));
