/** Forage enterprise: weather-driven curing, baling, testing and feed cover. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  availableForageKg,
  forageAlerts,
  forageCoverDays,
  forageFor,
  herdHeadCount,
  isForageCropId,
  isForageStorageId,
  setForageBudget,
  testForageLot,
} from '../../../src/farmbench/engine/forage.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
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
