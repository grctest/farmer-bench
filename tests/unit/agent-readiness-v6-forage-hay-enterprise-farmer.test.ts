/** Regressions for agent-readiness v6 forage-hay-enterprise-farmer findings (F-01..F-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  FORAGE_CROPS,
  forageBudgetClosure,
  forageCoverDays,
  forageCuttableStands,
  forageFor,
  forageInventoryCoverDays,
  setPastureAcres,
  WET_BALING_SEVERE_MOISTURE_PCT,
} from '../../src/farmbench/engine/forage.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'forage-v6';

function clockForDay(state: FarmState, day: number): FarmState['clock'] {
  return clockAtTick(
    (state.clock.yearIndex * DAYS_PER_CROP_YEAR +
      Math.min(DAYS_PER_CROP_YEAR, Math.max(1, day)) -
      1) *
      PHASES_PER_DAY,
  );
}

function pastureState(state: FarmState, pastureAcres?: number): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const assigned = setPastureAcres(
    state,
    field.id,
    pastureAcres ?? field.acres,
  );
  return {
    ...assigned,
    fields: assigned.fields.map((item) =>
      item.id === field.id
        ? {
            ...item,
            pastureAcres: pastureAcres ?? field.acres,
            forageKgHa: 1_500,
          }
        : item,
    ),
  };
}

function withHerdAndBudget(
  state: FarmState,
  targetHeadDays: number,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd, index) =>
      index === 0 ? { ...herd, speciesId: 'beef_cow_calf', head: 1 } : herd,
    ),
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [],
        lots: [],
        tests: [],
        budget: {
          targetHeadDays,
          note: 'v6',
          setYearIndex: state.clock.yearIndex,
          setDay: state.clock.day,
        },
      },
    },
  };
}

function withWindrow(
  state: FarmState,
  moisturePct: number,
  status: 'curing' | 'ready' = 'curing',
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [
          {
            fieldId: field.id,
            cropId: 'cover_mix',
            cutYearIndex: state.clock.yearIndex,
            cutDay: Math.max(1, state.clock.day - 3),
            cutAcres: field.acres,
            moisturePct,
            qualityPct: 82,
            rainHits: 0,
            status,
          },
        ],
        lots: [],
        tests: [],
      },
    },
  };
}

function completedForageOrder(
  operation: 'mow_forage' | 'bale_forage',
  fieldId: string,
  acres: number,
  cropId: 'cover_mix' | 'alfalfa' = 'cover_mix',
) {
  const base = createWorkOrder({
    id: `WO-V6-${operation}`,
    operation,
    fieldId,
    acres,
    createdTick: 0,
    plan: {
      passes: 1,
      distanceKm: 1,
      fieldEfficiency: 1,
      areaRateHaH: 1,
      areaRateAcH: 1,
      timeHours: 1,
    },
    effectData: { kind: 'forage_field', operation, cropId, storageId: 'barn' },
  });
  if (base.effectData?.kind !== 'forage_field') {
    throw new TypeError('bad effect data');
  }
  return {
    order: { ...base, status: 'complete' as const },
    effectData: base.effectData,
  };
}

const runBase = await createRun({ seed: SEED });

function sessionFor(state: FarmState) {
  return createSession({ ...runBase, state });
}

describe('F-01 year-boundary manage_forage status', () => {
  test('status on day 363 with an active windrow returns OK and matches observation', async () => {
    const base = buildStartingState(catalog);
    const state = withWindrow(
      { ...pastureState(base), clock: clockForDay(base, 363) },
      20,
    );
    const session = sessionFor(state);
    const result = await invokeTool(session, 'manage_forage', {
      action: 'status',
    });
    expect(result.code).toBe('OK');
    expect(session.harnessErrors).toHaveLength(0);
    const data = result.data as Record<string, unknown>;
    const statusWindow = data['cutWindow'] as Record<string, unknown>;
    expect(statusWindow).toBeDefined();
    const observed = buildObservation(session.run.state, { seed: SEED });
    const obsWindow = (
      observed as unknown as {
        v6?: { forage?: { cutWindow?: Record<string, unknown> } };
      }
    ).v6?.forage?.cutWindow;
    expect(obsWindow).toBeDefined();
    expect(statusWindow['canCut']).toBe(obsWindow['canCut']);
    expect(statusWindow['rainRiskDays']).toBe(obsWindow['rainRiskDays']);
    expect(statusWindow['daysToSafeBand']).toBe(obsWindow['daysToSafeBand']);
  });

  test('status on day 359 still returns OK (no off-by-one wrap)', async () => {
    const base = buildStartingState(catalog);
    const state = { ...base, clock: clockForDay(base, 359) };
    const session = sessionFor(state);
    const result = await invokeTool(session, 'manage_forage', {
      action: 'status',
    });
    expect(result.code).toBe('OK');
    expect(session.harnessErrors).toHaveLength(0);
  });
});

describe('F-02 pasture mow default acreage', () => {
  test('omitted acres defaults to pastureAcres and mints a windrow at that acreage', async () => {
    const base = buildStartingState(catalog);
    const state = pastureState(base, 10);
    const session = sessionFor(state);
    const scheduled = await invokeTool(session, 'manage_forage', {
      action: 'schedule',
      operation: 'mow_forage',
      fieldId: 'F-001',
      cropId: 'cover_mix',
    });
    expect(scheduled.code).toBe('OK');
    const order = session.run.state.workOrders.find(
      (candidate) =>
        candidate.effectData?.kind === 'forage_field' &&
        candidate.operation === 'mow_forage',
    );
    expect(order?.acres).toBe(10);
    if (order === undefined || order.effectData?.kind !== 'forage_field') {
      throw new TypeError('no order');
    }
    const completed = applyForageWorkOrderCompletion(
      session.run.state,
      { ...order, status: 'complete' },
      order.effectData,
      session.run.state.clock,
      SEED,
    );
    expect(forageFor(completed)?.fields[0]?.cutAcres).toBe(10);
    expect(forageFor(completed)?.fields).toHaveLength(1);
  });

  test('explicit acres above pastureAcres is refused and creates no order', async () => {
    const base = buildStartingState(catalog);
    const session = sessionFor(pastureState(base, 10));
    const refused = await invokeTool(session, 'manage_forage', {
      action: 'schedule',
      operation: 'mow_forage',
      fieldId: 'F-001',
      cropId: 'cover_mix',
      acres: 20,
    });
    expect(refused.code).toBe('CAPACITY_EXCEEDED');
    expect(session.run.state.workOrders).toHaveLength(0);
  });

  test('a failed mow completion emits a structured notice instead of a silent no-op', () => {
    const base = pastureState(buildStartingState(catalog), 10);
    const { order, effectData } = completedForageOrder(
      'mow_forage',
      'F-001',
      40,
    );
    const next = applyForageWorkOrderCompletion(
      base,
      order,
      effectData,
      base.clock,
      SEED,
    );
    expect(forageFor(next)?.fields ?? []).toHaveLength(0);
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'FORAGE_MOW_BLOCKED' &&
          notice.enablingTool === 'manage_forage',
      ),
    ).toBe(true);
  });
});

describe('F-03 manage_forage tokens are discoverable', () => {
  test('schema enums and description publish the action and operation tokens', () => {
    const tool = findTool('manage_forage');
    if (tool === undefined) throw new TypeError('missing manage_forage');
    expect(tool.description).toContain('mow_forage');
    expect(tool.description).toContain('bale_forage');
    const properties = tool.inputSchema?.['properties'] as Record<
      string,
      { readonly enum?: readonly string[] }
    >;
    expect(properties['action']?.enum).toEqual([
      'schedule',
      'test',
      'budget',
      'status',
      'dispose',
    ]);
    expect(properties['operation']?.enum).toEqual([
      'mow_forage',
      'rake_forage',
      'bale_forage',
    ]);
  });

  test('an invalid action rejection names the valid actions', async () => {
    const session = sessionFor(buildStartingState(catalog));
    const rejected = await invokeTool(session, 'manage_forage', {
      action: 'frobnicate',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    const data = rejected.data as Record<string, unknown>;
    expect(data['validActions']).toEqual([
      'schedule',
      'test',
      'budget',
      'status',
      'dispose',
    ]);
  });

  test('a direct invalid operation reply names the valid operations', () => {
    const tool = findTool('manage_forage');
    if (tool === undefined) throw new TypeError('missing manage_forage');
    const state = buildStartingState(catalog);
    const result = tool.invoke(
      state,
      { action: 'schedule', operation: 'mow', fieldId: 'F-001' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as Record<string, unknown>)['validOperations']).toEqual(
      ['mow_forage', 'rake_forage', 'bale_forage'],
    );
  });
});

describe('F-04 budget alias and validation', () => {
  test('budget is a numeric alias for targetHeadDays', async () => {
    const session = sessionFor(buildStartingState(catalog));
    const result = await invokeTool(session, 'manage_forage', {
      action: 'budget',
      budget: 300,
    });
    expect(result.code).toBe('OK');
    expect(forageFor(session.run.state)?.budget?.targetHeadDays).toBe(300);
  });

  test('a negative targetHeadDays is refused without overwriting the budget', async () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        forage: {
          fields: [],
          lots: [],
          tests: [],
          budget: {
            targetHeadDays: 100,
            note: 'keep',
            setYearIndex: 0,
            setDay: 1,
          },
        },
      },
    };
    const session = sessionFor(state);
    const rejected = await invokeTool(session, 'manage_forage', {
      action: 'budget',
      targetHeadDays: -1,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(forageFor(session.run.state)?.budget?.targetHeadDays).toBe(100);
  });
});

describe('F-05 cutWindow is always published', () => {
  test('a fresh farm with no forage seam still gets status.cutWindow', async () => {
    const session = sessionFor(buildStartingState(catalog));
    const result = await invokeTool(session, 'manage_forage', {
      action: 'status',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['cutWindow']).toBeDefined();
    const observed = buildObservation(session.run.state, { seed: SEED });
    const obsWindow = (
      observed as unknown as {
        v6?: { forage?: { cutWindow?: Record<string, unknown> } };
      }
    ).v6?.forage?.cutWindow;
    expect(obsWindow).toBeDefined();
    expect((data['cutWindow'] as Record<string, unknown>)['canCut']).toBe(
      obsWindow['canCut'],
    );
  });

  test('an active windrow keeps the same cutWindow shape', async () => {
    const session = sessionFor(withWindrow(buildStartingState(catalog), 20));
    const result = await invokeTool(session, 'manage_forage', {
      action: 'status',
    });
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['cutWindow']).toBeDefined();
  });
});

describe('F-06 coverDays vs budget closure basis', () => {
  test('an emergency feed purchase is reflected in inventoryCoverDays and labelled', async () => {
    const base = pastureState(buildStartingState(catalog));
    const state = withHerdAndBudget(base, 10);
    const next = advanceForageNight(state, state.clock, SEED);
    const closure = forageBudgetClosure(next);
    expect(closure.coverHeadDays).toBeGreaterThan(0);
    expect(forageInventoryCoverDays(next)).toBeGreaterThan(0);
    // The provenance-based cover still reads zero; the two bases are labelled.
    expect(forageCoverDays(next)).toBe(0);
    const session = sessionFor(next);
    const result = await invokeTool(session, 'manage_forage', {
      action: 'status',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['coverDaysBasis']).toBe('home-grown provenance lots');
    expect(data['inventoryCoverDaysBasis']).toBe(
      'all usable hay/silage inventory',
    );
    expect(data['inventoryCoverDays']).toBeGreaterThan(0);
  });
});

describe('F-07 forage lab fee posts to a laboratory account', () => {
  test('action=test debits laboratory and leaves crop_protection unchanged', async () => {
    const state = withWindrow(buildStartingState(catalog), 16, 'ready');
    const order = completedForageOrder('bale_forage', 'F-001', 40);
    const baled = applyForageWorkOrderCompletion(
      state,
      order.order,
      order.effectData,
      state.clock,
      SEED,
    );
    const lotId = forageFor(baled)?.lots[0]?.id;
    if (lotId === undefined) throw new TypeError('no lot');
    const session = sessionFor(baled);
    const cropProtectionBefore = accountBalanceCents(
      session.run.state.ledger,
      'crop_protection',
    );
    const tested = await invokeTool(session, 'manage_forage', {
      action: 'test',
      lotId,
    });
    expect(tested.code).toBe('OK');
    expect(accountBalanceCents(session.run.state.ledger, 'laboratory')).toBe(
      800,
    );
    expect(
      accountBalanceCents(session.run.state.ledger, 'crop_protection'),
    ).toBe(cropProtectionBefore);
  });
});

describe('F-08 harvest advisory and wet-baling boundary', () => {
  function matureAlfalfaField(state: FarmState): FarmState {
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const stand = {
      ...createCropStand({
        cropId: 'alfalfa',
        baseTempC: 5,
        upperTempC: 30,
        gddTarget: 1_000,
        plantingDay: 1,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 6,
        yieldUnit: 't/ac',
      }),
      stage: 'mature' as const,
      gddAccrued: 950,
      cumulativeQuality: 1,
    };
    return {
      ...state,
      fields: state.fields.map((item) =>
        item.id === field.id ? { ...item, cropStand: stand } : item,
      ),
    };
  }

  test('an alfalfa stand outside the harvest months gets a non-blocking advisory', () => {
    const base = matureAlfalfaField(buildStartingState(catalog));
    const march = { ...base, clock: clockForDay(base, 1) };
    const stands = forageCuttableStands(march);
    expect(stands).toHaveLength(1);
    expect(stands[0]?.harvestWindow.inHarvestWindow).toBe(false);
    expect(stands[0]?.harvestWindow.advisory).toContain('harvest months');
    const may = { ...base, clock: clockForDay(base, 62) };
    expect(forageCuttableStands(may)[0]?.harvestWindow.inHarvestWindow).toBe(
      true,
    );
  });

  test('18.1% bales with combustion risk; 18% is risk free; 22% is refused', () => {
    const dampState = withWindrow(
      pastureState(buildStartingState(catalog)),
      18.1,
    );
    const dampOrder = completedForageOrder('bale_forage', 'F-001', 40);
    const damp = applyForageWorkOrderCompletion(
      dampState,
      dampOrder.order,
      dampOrder.effectData,
      dampState.clock,
      SEED,
    );
    expect((forageFor(damp)?.lots[0]?.combustionRiskPct ?? 0) > 0).toBe(true);

    const exactState = withWindrow(
      pastureState(buildStartingState(catalog)),
      FORAGE_CROPS.cover_mix.safeMoistureBandPct[1],
    );
    const exact = applyForageWorkOrderCompletion(
      exactState,
      dampOrder.order,
      dampOrder.effectData,
      exactState.clock,
      SEED,
    );
    expect(forageFor(exact)?.lots[0]?.combustionRiskPct ?? 0).toBe(0);

    const severeState = withWindrow(
      pastureState(buildStartingState(catalog)),
      WET_BALING_SEVERE_MOISTURE_PCT,
    );
    const severe = applyForageWorkOrderCompletion(
      severeState,
      dampOrder.order,
      dampOrder.effectData,
      severeState.clock,
      SEED,
    );
    expect(
      severe.notices.some(
        (notice) =>
          notice.code === 'FORAGE_BALE_BLOCKED' &&
          (notice as { blockedCode?: string }).blockedCode ===
            'WET_BALING_COMBUSTION_RISK',
      ),
    ).toBe(true);
  });
});

describe('F-09 sell_forage product/crop argument trap', () => {
  function hayState(cropId: string): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-HAY-V6',
          productId: 'hay',
          quantity: 1_000,
          unit: 'kg',
          valueCents: 18_000,
          storageQuality: {
            cropId,
            curingDays: 0,
            storability: 1,
            storageLossPct: 0,
            handlingClass: 'forage',
            moisturePct: 16,
            storageId: 'barn',
            nightlySpoilageOwned: true,
            sugarContentPct: 0,
            tarePct: 0,
            storedYearIndex: 0,
            storedDay: 1,
          },
        },
      ],
    };
  }

  test('crop hay resolves as the product fallback', async () => {
    const session = sessionFor(hayState('cover_mix'));
    const sold = await invokeTool(session, 'sell_forage', {
      crop: 'hay',
      quantityKg: 100,
      lotId: 'L-HAY-V6',
    });
    expect(sold.code).toBe('OK');
    expect((sold.data as Record<string, unknown>)['product']).toBe('hay');
  });

  test('a conflicting crop is echoed and never relabels the lot', async () => {
    const session = sessionFor(hayState('cover_mix'));
    const sold = await invokeTool(session, 'sell_forage', {
      product: 'hay',
      crop: 'alfalfa',
      quantityKg: 100,
      lotId: 'L-HAY-V6',
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as Record<string, unknown>;
    expect(data['ignoredArgs']).toContain('crop');
    const lotAfter = session.run.state.inventory.find(
      (lot) => lot.id === 'L-HAY-V6',
    );
    expect(lotAfter?.storageQuality?.cropId).toBe('cover_mix');
    expect((data['revenueCents'] as number) / 100).toBe(18);
  });

  test('an unrecognized product and a pure crop id are rejected with accepted products', async () => {
    const session = sessionFor(hayState('cover_mix'));
    const badProduct = await invokeTool(session, 'sell_forage', {
      product: 'corn',
      quantityKg: 100,
      lotId: 'L-HAY-V6',
    });
    expect(badProduct.code).toBe('VALIDATION_ERROR');
    expect(
      (badProduct.data as Record<string, unknown>)['acceptedProducts'],
    ).toEqual(['hay', 'silage', 'alfalfa']);
    const cropOnly = await invokeTool(session, 'sell_forage', {
      crop: 'corn',
      quantityKg: 100,
      lotId: 'L-HAY-V6',
    });
    expect(cropOnly.code).toBe('VALIDATION_ERROR');
    expect(
      (cropOnly.data as Record<string, unknown>)['acceptedProducts'],
    ).toEqual(['hay', 'silage', 'alfalfa']);
  });
});
