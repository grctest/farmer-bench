/**
 * Engine-level probe for forage gates that are hard to reach through a single
 * seed-1 seasonal cut: storage capacity, wet-bale refusal, combustion cap,
 * pre-cut alerts and the rain-only cut window. Uses the real engine functions.
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  forageAlerts,
  forageCutWindow,
  forageFor,
  forageStorageStatus,
} from '../../../../src/farmbench/engine/forage.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const catalog = await loadCatalogBundle();
const results: Record<string, unknown> = {};

function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0 && field.id === 'F-001'
        ? { ...field, pastureAcres: 40, forageKgHa: 1500 }
        : field,
    ),
  };
}

function mowOrder(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const order = createWorkOrder({
    id: 'WO-PROBE-MOW',
    operation: 'mow_forage',
    fieldId: field.id,
    acres: 40,
    createdTick: 0,
    plan: { passes: 1, distanceKm: 1, fieldEfficiency: 1, areaRateHaH: 1, areaRateAcH: 1, timeHours: 1 },
    effectData: { kind: 'forage_field', operation: 'mow_forage', cropId: 'cover_mix', storageId: 'barn' },
  });
  return { ...order, status: 'complete' as const };
}

function baleOrder(state: FarmState, storageId = 'barn') {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const order = createWorkOrder({
    id: 'WO-PROBE-BALE',
    operation: 'bale_forage',
    fieldId: field.id,
    acres: 40,
    createdTick: 0,
    plan: { passes: 1, distanceKm: 1, fieldEfficiency: 1, areaRateHaH: 1, areaRateAcH: 1, timeHours: 1 },
    effectData: { kind: 'forage_field', operation: 'bale_forage', cropId: 'cover_mix', storageId },
  });
  return { ...order, status: 'complete' as const };
}

function cut(state: FarmState): FarmState {
  const order = mowOrder(state);
  if (order.effectData?.kind !== 'forage_field') throw new Error('bad effect');
  return applyForageWorkOrderCompletion(state, order, order.effectData, state.clock, SEED);
}

// A. Pre-cut alerts and rain-only cut window.
const preCut = base();
results.preCutAlerts = forageAlerts(preCut).map((alert) => alert.id);
results.cutWindowHighHumidityNoRain = forageCutWindow([
  { precipMm: 0 },
  { precipMm: 0 },
  { precipMm: 0 },
]);

// B. Storage capacity refusal with an existing field-stack lot.
const cutState = cut(base());
const windrow = forageFor(cutState)?.fields[0];
if (windrow === undefined) throw new Error('no windrow');
const readyState: FarmState = {
  ...cutState,
  extendedSystems: {
    ...cutState.extendedSystems,
    forage: {
      ...forageFor(cutState)!,
      fields: [{ ...windrow, status: 'ready', moisturePct: 17 }],
      lots: [
        {
          id: 'FORAGE-PROBE-EXISTING',
          inventoryLotId: 'L-PROBE-EXISTING',
          fieldId: 'F-001',
          cropId: 'cover_mix',
          storageId: 'field',
          harvestedYearIndex: 0,
          harvestedDay: 1,
          moisturePct: 12,
          qualityPct: 90,
          quantityKg: 20_000,
          valueCentsPerKg: 18,
          combustionRiskPct: 0,
          foragePriceFactor: 1,
          depleted: false,
        },
      ],
    },
  },
  inventory: [
    ...cutState.inventory,
    { id: 'L-PROBE-EXISTING', productId: 'hay', quantity: 20_000, unit: 'kg', valueCents: 360_000 },
  ],
} as FarmState;
const baleField = baleOrder(readyState, 'field');
if (baleField.effectData?.kind !== 'forage_field') throw new Error('bad effect');
const blocked = applyForageWorkOrderCompletion(
  readyState,
  baleField,
  baleField.effectData,
  readyState.clock,
  SEED,
);
const blockedNotice = blocked.notices.find((n) => n.code === 'FORAGE_BALE_BLOCKED');
results.storageCapacity = {
  storageStatus: forageStorageStatus(readyState),
  blockedNotice: blockedNotice ?? null,
  inventoryUnchanged: blocked.inventory.length === readyState.inventory.length,
  windrowKept: forageFor(blocked)?.fields[0]?.status,
};

// C. Wet bale refusal at the severe-moisture gate.
const wetState: FarmState = {
  ...cutState,
  extendedSystems: {
    ...cutState.extendedSystems,
    forage: {
      ...forageFor(cutState)!,
      fields: [{ ...windrow, status: 'ready', moisturePct: 22 }],
    },
  },
} as FarmState;
const wetOrder = baleOrder(wetState, 'barn');
if (wetOrder.effectData?.kind !== 'forage_field') throw new Error('bad effect');
const wetResult = applyForageWorkOrderCompletion(wetState, wetOrder, wetOrder.effectData, wetState.clock, SEED);
results.wetBaleRefusal = {
  notice: wetResult.notices.find((n) => n.code === 'FORAGE_BALE_BLOCKED') ?? null,
  lots: forageFor(wetResult)?.lots ?? [],
};

// D. Combustion cap: a salvage windrow at 21% moisture mints a risk lot, then
// each combustion night burns at most 20% of the lot.
const salvageState: FarmState = {
  ...cutState,
  extendedSystems: {
    ...cutState.extendedSystems,
    forage: {
      ...forageFor(cutState)!,
      fields: [{ ...windrow, status: 'curing', moisturePct: 21, rainHits: 2, qualityPct: 50, cutDay: 1 }],
    },
  },
} as FarmState;
const salvageOrder = baleOrder(salvageState, 'barn');
if (salvageOrder.effectData?.kind !== 'forage_field') throw new Error('bad effect');
const salvaged = applyForageWorkOrderCompletion(salvageState, salvageOrder, salvageOrder.effectData, salvageState.clock, SEED);
const salvageLot = forageFor(salvaged)?.lots[0];
results.salvageBale = {
  lot: salvageLot ?? null,
  notice: salvaged.notices.find((n) => n.code === 'FORAGE_BALE_BLOCKED') ?? null,
};
const combustionNights: unknown[] = [];
let burning = salvaged;
let alerted = false;
for (let day = 2; day <= 60 && !alerted; day++) {
  const before = forageFor(burning)?.lots[0]?.quantityKg ?? 0;
  burning = { ...burning, clock: { ...burning.clock, day } };
  burning = advanceForageNight(burning, burning.clock, SEED);
  const after = forageFor(burning)?.lots[0]?.quantityKg ?? 0;
  const notice = burning.notices.find((n) => n.code === 'FORAGE_COMBUSTION' && n.day === day);
  if (lossExceedsCap(before, after)) {
    combustionNights.push({ day, before, after, capViolated: true });
  }
  if (notice !== undefined) {
    alerted = true;
    combustionNights.push({
      day,
      before,
      after,
      burned: before - after,
      maxAllowed: Math.floor(before * 0.2),
      notice: notice.code,
      alertInState: forageAlerts(burning).some((a) => a.id.startsWith('forage:combustion:')),
    });
  }
}
results.combustion = { nights: combustionNights, alertedWithin60Days: alerted };

function lossExceedsCap(before: number, after: number): boolean {
  // spoilage (0.5%/30 = 0.0167%/day) plus combustion (<=20%) may both hit.
  return after < before - Math.floor(before * 0.2002) - 2;
}

console.log(JSON.stringify(results, null, 2));
