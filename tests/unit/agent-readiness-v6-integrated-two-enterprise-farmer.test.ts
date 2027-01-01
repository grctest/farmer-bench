/** Regressions for agent-readiness v6 integrated-two-enterprise-farmer findings (F19-02, F19-03, F19-04, F19-01 re-verify). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  effectiveHives,
  effectiveHivesForField,
  HIVE_POPULATION_REFERENCE,
} from '../../src/farmbench/engine/bees.ts';
import { harvestPollinationValueFactor } from '../../src/farmbench/engine/crop-completion-harvest.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  forageAlerts,
  forageBudgetClosure,
  forageCoverDays,
} from '../../src/farmbench/engine/forage.ts';
import { storedForageRationKgPerHead } from '../../src/farmbench/engine/livestock-nutrition.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

function withForageBudget(state: FarmState, targetHeadDays: number): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [],
        lots: [],
        tests: [],
        budget: {
          targetHeadDays,
          note: 'f19-02',
          setYearIndex: state.clock.yearIndex,
          setDay: state.clock.day,
        },
      },
    },
  };
}

function cattleState(overrides: {
  readonly ration?: readonly string[];
  readonly paddockId?: string;
  readonly head?: number;
}): FarmState {
  const herd = base.livestock[0];
  if (herd === undefined) throw new TypeError('no opening herd');
  const state: FarmState = {
    ...base,
    livestock: [
      {
        ...herd,
        speciesId: 'beef_cow_calf',
        head: overrides.head ?? 10,
        feedReserveKg: 0,
        ...(overrides.ration === undefined
          ? {}
          : { feedLot: { components: overrides.ration } }),
        ...(overrides.paddockId === undefined
          ? {}
          : { paddockId: overrides.paddockId }),
      },
    ],
  };
  return withForageBudget(state, 30);
}

const colony = (id: string, placementFactor: number) => ({
  colony: {
    id,
    population: HIVE_POPULATION_REFERENCE,
    healthPct: 100,
    honeyKg: 0,
    miteLevel: 0,
  },
  valueCents: 0,
  placementFactor,
});

function apiaryState(
  seams: readonly { readonly colonyId: string; readonly fieldId: string }[],
): FarmState {
  return {
    ...base,
    apiary: [colony('B-001', 0.655)],
    apiarySeams: seams,
  };
}

describe('F19-02 forage budget demand follows persisted herd ration state', () => {
  test('incomplete stored-forage ration raises the winter cover alert', () => {
    const state = cattleState({ ration: ['hay'] });
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const demand = storedForageRationKgPerHead(herd);
    expect(demand.hayKgPerHeadDay).toBeGreaterThan(0);
    expect(demand.silageKgPerHeadDay).toBe(0);
    expect(demand.usingStoredForage).toBe(true);
    const closure = forageBudgetClosure(state);
    expect(closure.emergencyFeedKg).toBeGreaterThan(0);
    expect(closure.rationBasis).toContain('stored-forage');
    expect(
      forageAlerts(state).some((alert) => alert.id === 'forage:cover'),
    ).toBe(true);
  });

  test('a ration missing its stored forage still reports the winter need', () => {
    const state = cattleState({ ration: ['cattle-grain'] });
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const demand = storedForageRationKgPerHead(herd);
    expect(demand.hayKgPerHeadDay).toBeGreaterThan(0);
    expect(demand.silageKgPerHeadDay).toBeGreaterThan(0);
    expect(demand.basis).toContain('missing stored forage');
  });

  test('pasture and complete TMR herds make no stored-forage claim', () => {
    const pasture = cattleState({ ration: ['hay'], paddockId: 'P-001' });
    expect(forageBudgetClosure(pasture).emergencyFeedKg).toBe(0);
    expect(
      forageAlerts(pasture).some((alert) => alert.id === 'forage:cover'),
    ).toBe(false);
    const tmr = cattleState({ ration: ['tmr-ration'] });
    expect(forageBudgetClosure(tmr).emergencyFeedKg).toBe(0);
    expect(forageAlerts(tmr).some((alert) => alert.id === 'forage:cover')).toBe(
      false,
    );
  });

  test('a fed complete stored-forage ration keeps the species hay claim', () => {
    const state = cattleState({ ration: ['hay', 'mineral-mix'] });
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const demand = storedForageRationKgPerHead(herd);
    expect(demand.basis).toBe('persisted stored-forage ration');
    expect(forageCoverDays(state)).toBe(0);
  });

  test('the budget target alone cannot fabricate demand for a pastured herd', () => {
    const pasture = cattleState({ ration: ['hay'], paddockId: 'P-001' });
    const bigger = withForageBudget(pasture, 9999);
    expect(forageBudgetClosure(bigger).emergencyFeedKg).toBe(0);
    expect(forageCoverDays(bigger)).toBe(0);
  });
});

describe('F19-04 effectiveHives is scoped to the seam field', () => {
  test('a colony seamed to F-001 does not credit F-002', () => {
    const state = apiaryState([{ colonyId: 'B-001', fieldId: 'F-001' }]);
    expect(effectiveHivesForField(state, 'F-001')).toBeCloseTo(0.655, 10);
    expect(effectiveHivesForField(state, 'F-002')).toBe(0);
  });

  test('a colony with no seam keeps the legacy farm-wide credit', () => {
    const state = apiaryState([]);
    expect(effectiveHivesForField(state, 'F-001')).toBeCloseTo(0.655, 10);
    expect(effectiveHivesForField(state, 'F-002')).toBeCloseTo(0.655, 10);
  });

  test('a no-field call keeps the original farm-wide total', () => {
    const state = apiaryState([{ colonyId: 'B-001', fieldId: 'F-001' }]);
    expect(effectiveHives(state.apiary)).toBeCloseTo(0.655, 10);
  });
});

describe('F19-01 harvest pollination settlement reads the shared hive factor', () => {
  test('hives raise the harvest factor and root crops stay capped at 1', () => {
    const clock = {
      yearIndex: 0,
      day: 280,
      phase: 'afternoon' as const,
      ticks: 0,
    };
    const weather = dailyWeather('f19-pollination', clock.day);
    const bare = harvestPollinationValueFactor({
      state: base,
      fieldId: 'F-001',
      cropId: 'dry_bean',
      acres: 40,
      clock,
      weather,
    });
    const hived: FarmState = {
      ...base,
      apiary: [colony('B-001', 0.655)],
    };
    const withHives = harvestPollinationValueFactor({
      state: hived,
      fieldId: 'F-001',
      cropId: 'dry_bean',
      acres: 40,
      clock,
      weather,
    });
    expect(withHives).toBeGreaterThan(bare);
    expect(
      harvestPollinationValueFactor({
        state: hived,
        fieldId: 'F-001',
        cropId: 'potato',
        acres: 40,
        clock,
        weather,
      }),
    ).toBe(1);
  });
});

describe('F19-03 no-argument plant auto-binds and a queued order can be activated', () => {
  test('plant_field auto-binds the owned tractor and planter', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { ...run.state.clock, phase: 'morning', day: 101, ticks: 400 },
        supplyShocks: {
          records: [],
          lastUpdateYearIndex: run.state.clock.yearIndex,
          lastUpdateDay: run.state.clock.day,
        },
        fields: run.state.fields.map((field) => ({
          ...field,
          soil: { ...field.soil, temperatureC: 12 },
          trafficable: true,
        })),
      },
    });
    await invokeTool(session, 'order_input', {
      product: 'seed-canola',
      quantity: 220,
    });
    await invokeTool(session, 'advance_one_day');
    const planted = await invokeTool(session, 'plant_field', {
      fieldId: 'F-001',
      cropId: 'canola',
      seed_units: 198,
    });
    expect(planted.code).toBe('OK');
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.operation === 'plant',
    );
    expect(order).toBeDefined();
    expect(order?.status).toBe('active');
    expect(order?.machineId).toBe('row_crop_tractor_150');
    expect(order?.configuredAttachmentId).toBe('planter_8row');
    expect(order?.operatorId).toBe('W-owner');
  });

  test('activate_work_order lifts a queued plant order instead of no-op', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { ...run.state.clock, phase: 'morning', day: 101, ticks: 400 },
        supplyShocks: {
          records: [],
          lastUpdateYearIndex: run.state.clock.yearIndex,
          lastUpdateDay: run.state.clock.day,
        },
        fields: run.state.fields.map((field) => ({
          ...field,
          soil: { ...field.soil, temperatureC: 12 },
          trafficable: true,
        })),
      },
    });
    await invokeTool(session, 'order_input', {
      product: 'seed-canola',
      quantity: 220,
    });
    await invokeTool(session, 'advance_one_day');
    await invokeTool(session, 'plant_field', {
      fieldId: 'F-001',
      cropId: 'canola',
      seed_units: 198,
    });
    const created = session.run.state.workOrders.find(
      (candidate) => candidate.operation === 'plant',
    );
    if (created === undefined) throw new TypeError('no plant order');
    const queuedState = {
      ...session.run.state,
      workOrders: session.run.state.workOrders.map((candidate) => {
        if (candidate.id !== created.id) return candidate;
        const { configuredAttachmentId: _attachment, ...rest } = candidate;
        return {
          ...rest,
          status: 'queued' as const,
          machineId: null,
          operatorId: null,
        };
      }),
    };
    const session2 = createSession({ ...run, state: queuedState });
    const activated = await invokeTool(session2, 'activate_work_order', {
      orderId: created.id,
      machine_id: 'utility_tractor_75',
      attachmentId: 'planter_8row',
      operator: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const after = session2.run.state.workOrders.find(
      (candidate) => candidate.id === created.id,
    );
    expect(after?.status).toBe('active');
    expect(after?.machineId).toBe('utility_tractor_75');
    expect(after?.configuredAttachmentId).toBe('planter_8row');
  });
});
