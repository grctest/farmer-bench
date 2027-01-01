/** Forage enterprise: weather-driven curing, baling, testing and feed cover. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { advanceStoredCropQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  availableForageKg,
  baleForage,
  FORAGE_STORAGE,
  forageAlerts,
  forageCoverDays,
  forageFor,
  herdHeadCount,
  isForageCropId,
  isForageStorageId,
  setForageBudget,
  syncForageProvenance,
  testForageLot,
} from '../../../src/farmbench/engine/forage.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'forage-tests';

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  const state = buildStartingState(catalog);
  // A forage cut needs measured standing biomass and the feed budget needs a
  // species with a winter stored-forage ration: the opening field carries no
  // stand and the opening flock eats no winter hay.
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0
        ? { ...field, pastureAcres: field.acres, forageKgHa: 1_500 }
        : field,
    ),
    livestock: state.livestock.map((herd, index) =>
      index === 0 ? { ...herd, speciesId: 'beef_cow_calf', head: 1 } : herd,
    ),
  };
}

function clockForDay(state: FarmState, day: number): FarmState['clock'] {
  return clockAtTick(
    (state.clock.yearIndex * DAYS_PER_CROP_YEAR +
      Math.min(DAYS_PER_CROP_YEAR, Math.max(1, day)) -
      1) *
      PHASES_PER_DAY,
  );
}

function forageOrder(
  state: FarmState,
  operation: 'mow_forage' | 'rake_forage' | 'bale_forage',
  fieldId: string,
  extra: Record<string, unknown> = {},
  acresOverride?: number,
) {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) throw new TypeError('no field');
  const proposed = createWorkOrder({
    id: `WO-FORAGE-${operation}`,
    operation,
    fieldId,
    acres: acresOverride ?? field.acres,
    createdTick: 0,
    plan: {
      passes: 1,
      distanceKm: 1,
      fieldEfficiency: 1,
      areaRateHaH: 1,
      areaRateAcH: 1,
      timeHours: 1,
    },
    effectData: {
      kind: 'forage_field',
      operation,
      cropId: 'cover_mix',
      ...extra,
    },
  });
  return { ...proposed, status: 'complete' as const };
}

function settled(
  state: FarmState,
  operation: 'mow_forage' | 'rake_forage' | 'bale_forage',
  extra: Record<string, unknown> = {},
  acresOverride?: number,
): FarmState {
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new TypeError('no field');
  const order = forageOrder(state, operation, fieldId, extra, acresOverride);
  if (order.effectData?.kind !== 'forage_field') {
    throw new TypeError('bad effect data');
  }
  return applyForageWorkOrderCompletion(
    state,
    order,
    order.effectData,
    state.clock,
    SEED,
  );
}

function readyWindrow(state: FarmState): FarmState {
  let next = settled(state, 'mow_forage');
  for (let day = 1; day <= 60; day += 1) {
    next = {
      ...next,
      clock: clockForDay(next, day),
    };
    next = advanceForageNight(next, next.clock, SEED);
    if (forageFor(next)?.fields[0]?.status === 'ready') break;
  }
  return next;
}

// @lat: [[crops#Forage enterprise]]
// @lat: [[unit-engine#Forage enterprise]]
describe('forage enterprise', () => {
  test('crop and storage vocabularies are closed', () => {
    expect(isForageCropId('alfalfa')).toBe(true);
    expect(isForageCropId('wheat')).toBe(false);
    expect(isForageStorageId('barn')).toBe(true);
    expect(isForageStorageId('castle')).toBe(false);
  });

  test('absent seam is neutral', async () => {
    const state = await base();
    expect(forageFor(state)).toBeUndefined();
    expect(forageCoverDays(state)).toBe(0);
    expect(forageAlerts(state)).toHaveLength(0);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('mowing starts a curing windrow with weather-derived moisture', async () => {
    const state = await base();
    const cut = settled(state, 'mow_forage');
    const windrow = forageFor(cut)?.fields[0];
    expect(windrow?.status).toBe('curing');
    expect(windrow?.moisturePct).toBeGreaterThan(0);
    expect(windrow?.moisturePct).toBeLessThanOrEqual(88);
    expect(windrow?.rainHits).toBe(0);
    expect(() => assertStateInvariants(cut)).not.toThrow();
  });

  test('curing is deterministic and rain leaves a visible quality mark', async () => {
    const state = await base();
    const cut = settled(state, 'mow_forage');
    const first = advanceForageNight(cut, cut.clock, SEED);
    const second = advanceForageNight(cut, cut.clock, SEED);
    expect(forageFor(first)?.fields[0]).toEqual(forageFor(second)?.fields[0]);
    let rained = false;
    let next = cut;
    for (let day = 2; day <= 30; day += 1) {
      next = { ...next, clock: clockForDay(next, day) };
      next = advanceForageNight(next, next.clock, SEED);
      if ((forageFor(next)?.fields[0]?.rainHits ?? 0) > 0) {
        rained = true;
        break;
      }
    }
    if (rained) {
      expect(
        forageAlerts(next).some((alert) => alert.id.startsWith('forage:rain:')),
      ).toBe(true);
    }
  });

  test('baling needs a ready windrow and mints a provenance inventory lot', async () => {
    const state = await base();
    const unripe = settled(state, 'bale_forage', { storageId: 'barn' }, 5);
    expect(forageFor(unripe)?.lots ?? []).toHaveLength(0);
    const ready = readyWindrow(state);
    expect(forageFor(ready)?.fields[0]?.status).toBe('ready');
    const baled = settled(ready, 'bale_forage', { storageId: 'barn' }, 5);
    const lot = forageFor(baled)?.lots[0];
    expect(lot).toBeDefined();
    expect(lot?.quantityKg).toBeGreaterThan(0);
    expect(lot?.valueCentsPerKg).toBeGreaterThan(0);
    expect(
      baled.inventory.some((item) => item.id === lot?.inventoryLotId),
    ).toBe(true);
    expect(forageFor(baled)?.fields[0]?.status).toBe('baled');
    expect(() => assertStateInvariants(baled)).not.toThrow();
  });

  test('baleForage is a published seam that mints the lot directly', async () => {
    const ready = readyWindrow(await base());
    const fieldId = ready.fields[0]?.id ?? '';
    const baled = baleForage(ready, fieldId, 5, 'barn', ready.clock, SEED);
    expect(baled.ok).toBe(true);
    expect(forageFor(baled.state)?.lots).toHaveLength(1);
  });

  test('a damp field bale spoils faster and loses provenance quality', async () => {
    const state = await base();
    const baledAt = (moisturePct: number): FarmState => {
      const cut = settled(state, 'mow_forage');
      const seam = forageFor(cut);
      if (seam === undefined) throw new TypeError('no seam');
      const staged: FarmState = {
        ...cut,
        extendedSystems: {
          ...cut.extendedSystems,
          forage: {
            ...seam,
            fields: seam.fields.map((field) => ({
              ...field,
              status: 'ready' as const,
              moisturePct,
              qualityPct: 92,
              rainHits: 0,
            })),
          },
        },
      };
      const baled = settled(staged, 'bale_forage', { storageId: 'field' });
      const baledSeam = forageFor(baled);
      if (baledSeam === undefined) throw new TypeError('no seam');
      // Isolate the spoilage rate from the combustion draw this test is not
      // about: the damp lot keeps its moisture stamp and loses the risk draw.
      return {
        ...baled,
        extendedSystems: {
          ...baled.extendedSystems,
          forage: {
            ...baledSeam,
            lots: baledSeam.lots.map((lot) => ({
              ...lot,
              combustionRiskPct: 0,
            })),
          },
        },
      };
    };
    let dry = baledAt(16);
    let damp = baledAt(20);
    const startDry = forageFor(dry)?.lots[0]?.quantityKg ?? 0;
    const startDamp = forageFor(damp)?.lots[0]?.quantityKg ?? 0;
    for (let day = 2; day <= 31; day += 1) {
      dry = { ...dry, clock: clockForDay(dry, day) };
      damp = { ...damp, clock: clockForDay(damp, day) };
      dry = advanceForageNight(dry, dry.clock, SEED);
      damp = advanceForageNight(damp, damp.clock, SEED);
    }
    const dryLot = forageFor(dry)?.lots[0];
    const dampLot = forageFor(damp)?.lots[0];
    const dryLoss = startDry - (dryLot?.quantityKg ?? 0);
    const dampLoss = startDamp - (dampLot?.quantityKg ?? 0);
    expect(dryLoss).toBeGreaterThan(0);
    expect(dampLoss).toBeGreaterThanOrEqual(Math.floor(dryLoss * 1.2));
    expect(dampLot?.qualityPct ?? 100).toBeLessThan(92);
    expect(dryLot?.qualityPct ?? 0).toBeGreaterThan(dampLot?.qualityPct ?? 0);
    expect(() => assertStateInvariants(damp)).not.toThrow();
  });

  test('the stored-lot moisture multiplier scales above the safe band', async () => {
    const state = await base();
    const lotAt = (moisturePct: number, index: number): InventoryLotState => ({
      id: `L-FORAGE-CLOCK-${index}`,
      productId: 'hay',
      quantity: 10_000,
      unit: 'kg',
      valueCents: 180_000,
      storageQuality: {
        cropId: 'alfalfa',
        handlingClass: 'forage',
        storageId: 'field',
        moisturePct,
        storability: 1,
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
      },
    });
    const advanced = advanceStoredCropQuality([lotAt(16, 0), lotAt(20, 1)], {
      ...state.clock,
      day: 91,
    });
    const dryLoss = advanced[0]?.storageQuality?.storageLossPct ?? 0;
    const dampLoss = advanced[1]?.storageQuality?.storageLossPct ?? 0;
    expect(dryLoss).toBeGreaterThan(0);
    expect(dampLoss).toBeGreaterThan(dryLoss * 1.2);
  });

  test('barn storage carries a per-kg cost the field stack avoids', async () => {
    const state = await base();
    const barn = settled(readyWindrow(state), 'bale_forage', {
      storageId: 'barn',
    });
    const field = settled(readyWindrow(state), 'bale_forage', {
      storageId: 'field',
    });
    const barnCost = state.finance.cashCents - barn.finance.cashCents;
    const fieldCost = state.finance.cashCents - field.finance.cashCents;
    const barnKg = forageFor(barn)?.lots[0]?.quantityKg ?? 0;
    expect(FORAGE_STORAGE.barn.costCentsPerKg).toBeGreaterThan(0);
    expect(barnCost).toBe(barnKg * FORAGE_STORAGE.barn.costCentsPerKg);
    expect(fieldCost).toBe(0);
  });

  test('a provenance lot must match its backing inventory row', async () => {
    const baled = settled(readyWindrow(await base()), 'bale_forage', {
      storageId: 'barn',
    });
    const lot = forageFor(baled)?.lots[0];
    if (lot === undefined) throw new TypeError('no lot');
    const drifted: FarmState = {
      ...baled,
      inventory: baled.inventory.map((item) =>
        item.id === lot.inventoryLotId
          ? { ...item, quantity: item.quantity - 10 }
          : item,
      ),
    };
    expect(() => assertStateInvariants(drifted)).toThrow();
    expect(() =>
      assertStateInvariants(syncForageProvenance(drifted)),
    ).not.toThrow();
    expect(forageFor(syncForageProvenance(drifted))?.lots[0]?.quantityKg).toBe(
      lot.quantityKg - 10,
    );
  });

  test('lab tests resolve after the seeded turnaround', async () => {
    const ready = readyWindrow(await base());
    const baled = settled(ready, 'bale_forage', { storageId: 'barn' }, 5);
    const lotId = forageFor(baled)?.lots[0]?.id;
    if (lotId === undefined) throw new TypeError('no lot');
    const ordered = testForageLot(baled, lotId, baled.clock);
    expect(ordered.ok).toBe(true);
    if (!ordered.ok) throw new TypeError('test failed');
    const early = advanceForageNight(ordered.state, ordered.state.clock, SEED);
    expect(forageFor(early)?.tests[0]?.rfv).toBeUndefined();
    const later = {
      ...ordered.state,
      clock: clockForDay(ordered.state, ordered.state.clock.day + 4),
    };
    const done = advanceForageNight(later, later.clock, SEED);
    // The resolved test is pruned on the Night pass and revalues the lot.
    expect(forageFor(done)?.tests).toHaveLength(0);
    expect(forageFor(done)?.lots[0]?.testedRfv).toBeGreaterThan(0);
    expect(() => assertStateInvariants(done)).not.toThrow();
  });

  test('feed budget compares home-grown cover with the target', async () => {
    const ready = readyWindrow(await base());
    const baled = settled(ready, 'bale_forage', { storageId: 'barn' }, 5);
    expect(availableForageKg(baled)).toBeGreaterThan(0);
    expect(forageCoverDays(baled)).toBeGreaterThan(0);
    const target = Math.ceil(
      (forageCoverDays(baled) + 10) * Math.max(1, herdHeadCount(baled)),
    );
    const budget = setForageBudget(baled, target, 'winter', baled.clock);
    expect(budget.ok).toBe(true);
    if (!budget.ok) throw new TypeError('budget failed');
    expect(forageFor(budget.state)?.budget?.targetHeadDays).toBe(target);
    expect(
      forageAlerts(budget.state).some((alert) => alert.id === 'forage:cover'),
    ).toBe(true);
  });

  test('forage alerts appear in the daily observation', async () => {
    const cut = settled(await base(), 'mow_forage');
    const ready = readyWindrow(cut);
    expect(
      buildObservation(ready).alerts.some((alert) =>
        alert.id.startsWith('forage:'),
      ),
    ).toBe(true);
  });

  test('invariants reject malformed forage records', async () => {
    const cut = settled(await base(), 'mow_forage');
    const invalid = {
      ...cut,
      extendedSystems: {
        ...cut.extendedSystems,
        forage: {
          ...forageFor(cut),
          fields: [{ ...forageFor(cut)?.fields[0], cropId: 'wheat' }],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('forage tools are reachable through the dispatcher', async () => {
    const run = await createRunForForage();
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_forage', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'manage_forage', {
      action: 'test',
      lotId: 'NO-LOT',
    });
    expect(bad.code).toBe('NOT_FOUND');
  });
});

async function createRunForForage() {
  const { createRun } = await import('../../../src/farmbench/engine/facade.ts');
  return createRun({ seed: 'forage-tools' });
}

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advanceForageNight).not.toBeAny();
expectTypeOf(applyForageWorkOrderCompletion).not.toBeAny();
expectTypeOf(forageCoverDays).not.toBeAny();
