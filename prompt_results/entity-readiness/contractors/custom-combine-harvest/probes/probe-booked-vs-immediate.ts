/**
 * Fixed-seed engine probe: compare an immediate `combine_harvest` hire with a
 * booked (Night) `combine_harvest` settlement on the same state, to test the
 * gate parity and combine-loss parity claims (CH-01, CH-02, CH-05).
 *
 * Seed: `cch-audit-01` (catalog-seeded weather/pool; the probe injects a mature
 * corn stand on F-001 at run day 150, exactly like the committed readiness
 * test). Horizon probed: single-day settlement only. No model provider.
 *
 * Run from the repository root:
 *   bun prompt_results/entity-readiness/contractors/custom-combine-harvest/probes/probe-booked-vs-immediate.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  settleDueContractorBookings,
} from '../../../../../src/farmbench/engine/coop-system.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'cch-audit-01';

function cropStand(stage: 'mature' | 'grain_fill' = 'mature') {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage,
    biologicalYieldPerAcre: 150,
  };
}

function withStand(stage: 'mature' | 'grain_fill' = 'mature'): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...base,
    clock: { ...base.clock, day: 150, ticks: (150 - 1) * 4 },
    fields: [{ ...field, cropStand: cropStand(stage) }, ...base.fields.slice(1)],
  };
}

function dueBooking(
  overrides: Partial<ScheduledItemState> = {},
): ScheduledItemState {
  return {
    id: 'CONTRACTOR-combine_harvest-51-1',
    dueDay: 51,
    dueYearIndex: 0,
    kind: CONTRACTOR_BOOKING_KIND,
    amountCents: 140_000,
    productId: 'combine_harvest',
    quantity: 4,
    unit: 'crew-days',
    supplierId: 'F-001',
    ...overrides,
  };
}

function cornBushels(state: FarmState): number {
  return state.inventory
    .filter((lot) => lot.productId === 'corn')
    .reduce((total, lot) => total + lot.quantity, 0);
}

const hireTool = findTool('hire_contractor');
if (hireTool === undefined) throw new Error('hire_contractor missing');

const out: Record<string, unknown> = {};

// ---- 1. mature stand: immediate vs booked quantity (combine-loss parity)
const immediateState = withStand('mature');
const immediate = hireTool.invoke(
  immediateState,
  { service: 'combine_harvest', fieldId: 'F-001' },
  { catalog, seed: SEED },
);
const bookedState = { ...withStand('mature'), scheduled: [dueBooking()] };
const clock = clockAtTick(203);
const booked = settleDueContractorBookings(bookedState, clock, SEED, {
  crops: catalog.crops,
  grainHandling: catalog.grainHandling,
});
out.matureParity = {
  immediateCode: immediate.code,
  immediateEffect: (immediate.data as Record<string, unknown>)['effect'],
  immediateCornBu: Number(cornBushels(immediate.state).toFixed(2)),
  immediateHarvestLogs: immediate.state.harvestLog?.length ?? 0,
  bookedCornBu: Number(cornBushels(booked).toFixed(2)),
  bookedHarvestLogs: booked.harvestLog?.length ?? 0,
  bookedStand: booked.fields[0]?.cropStand?.stage ?? null,
  bookedCashDelta: booked.finance.cashCents - bookedState.finance.cashCents,
};

// ---- 2. untrafficable field: does the booked path refuse like the immediate path?
const saturated = {
  ...withStand('mature'),
};
const satField = saturated.fields[0];
if (satField === undefined) throw new Error('field missing');
const saturatedState: FarmState = {
  ...saturated,
  fields: [
    {
      ...satField,
      trafficable: false,
    },
    ...saturated.fields.slice(1),
  ],
};
const satImmediate = hireTool.invoke(
  saturatedState,
  { service: 'combine_harvest', fieldId: 'F-001' },
  { catalog, seed: SEED },
);
const satBooked = settleDueContractorBookings(
  { ...saturatedState, scheduled: [dueBooking()] },
  clock,
  SEED,
  { crops: catalog.crops, grainHandling: catalog.grainHandling },
);
out.saturatedGate = {
  immediateCode: satImmediate.code,
  immediateStandAfter: satImmediate.state.fields[0]?.cropStand?.stage ?? null,
  bookedStandAfter: satBooked.fields[0]?.cropStand?.stage ?? null,
  bookedCashDelta: satBooked.finance.cashCents - saturatedState.finance.cashCents,
  bookedNotices: satBooked.notices
    .filter((notice) => notice.code.startsWith('CONTRACTOR'))
    .map((notice) => notice.code),
};

// ---- 2b. idempotency: a second Night pass must not double-charge or double-award
const bookedAgain = settleDueContractorBookings(booked, clock, SEED, {
  crops: catalog.crops,
  grainHandling: catalog.grainHandling,
});
out.idempotency = {
  scoreAfterFirst: booked.reputation?.counterparties['contractor']?.score ?? null,
  scoreAfterSecond: bookedAgain.reputation?.counterparties['contractor']?.score ?? null,
  cashAfterFirst: booked.finance.cashCents,
  cashAfterSecond: bookedAgain.finance.cashCents,
};

// ---- 3. full grain bin: BIN_FULL gate parity
const bin = buildStartingState(catalog).structures.find(
  (structure) => structure.capacityUnit === 'bu',
);
if (bin === undefined) throw new Error('no bushel structure');
const fullInventory = [
  ...buildStartingState(catalog).inventory,
  {
    id: 'L-PROBE-BIN-FULL',
    productId: 'corn',
    quantity: bin.capacity,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: bin.id,
  },
];
const binFullState: FarmState = {
  ...withStand('mature'),
  inventory: fullInventory as FarmState['inventory'],
};
const binImmediate = hireTool.invoke(
  binFullState,
  { service: 'combine_harvest', fieldId: 'F-001' },
  { catalog, seed: SEED },
);
const binBooked = settleDueContractorBookings(
  { ...binFullState, scheduled: [dueBooking()] },
  clock,
  SEED,
  { crops: catalog.crops, grainHandling: catalog.grainHandling },
);
out.binFullGate = {
  immediateCode: binImmediate.code,
  immediateStandAfter: binImmediate.state.fields[0]?.cropStand?.stage ?? null,
  immediateCashDelta: binImmediate.state.finance.cashCents - binFullState.finance.cashCents,
  bookedStandAfter: binBooked.fields[0]?.cropStand?.stage ?? null,
  bookedCashDelta: binBooked.finance.cashCents - binFullState.finance.cashCents,
  binFullNotices: binBooked.notices.filter((notice) => notice.code === 'BIN_FULL').length,
};

console.log(JSON.stringify(out, null, 2));
