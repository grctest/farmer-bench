import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../src/farmbench/engine/livestock.ts';
import {
  penConditionBand,
  penConditionGainFactor,
} from '../src/farmbench/engine/livestock-husbandry.ts';
import { heatIntakeFactor } from '../src/farmbench/engine/livestock-ration.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#livestock-outage-gate]]
const catalog = await loadCatalogBundle();
const SEED = 'livestock-outage-gate';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withOutage(state: FarmState, clear: boolean): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      waterOps: {
        frostArms: [],
        heatedTroughs: [],
        troughChecks: [
          {
            id: `TROUGH-${state.clock.yearIndex}-${state.clock.day}-H-001`,
            herdId: 'H-001',
            day: state.clock.day,
            frozenFraction: 1,
            heated: false,
            clear,
          },
        ],
      },
    },
    livestock: state.livestock.map((herd) =>
      herd.id === 'H-001' && clear
        ? { ...herd, stockWaterClearDay: state.clock.day }
        : herd,
    ),
  };
}

function feedlotState(beddingConditionPct: number): FarmState {
  let state = buildStartingState(catalog);
  state = {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'T-FEED',
        productId: 'cattle-grain',
        quantity: 1000,
        unit: 'kg',
        valueCents: 30_000,
      },
      {
        id: 'T-HAY',
        productId: 'hay',
        quantity: 1000,
        unit: 'kg',
        valueCents: 18_000,
      },
    ],
  };
  const bought = buyLivestock(
    state,
    { speciesId: 'feedlot', head: 10 },
    {
      catalog,
      seed: SEED,
    },
  );
  expect(bought.code).toBe('OK');
  state = bought.state;
  for (const lotId of ['T-FEED', 'T-HAY']) {
    const fed = manageLivestock(
      state,
      {
        action: 'feed',
        herdId: 'H-001',
        inventoryLotId: lotId,
        quantityKg: 100,
        components: ['cattle-grain', 'hay'],
      },
      { catalog, seed: SEED },
    );
    expect(fed.code).toBe('OK');
    state = fed.state;
  }
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.speciesId === 'feedlot'
        ? {
            ...herd,
            avgWeightKg: 300,
            waterReserveL: 2000,
            feedReserveKg: 300,
            predation: {
              events: [],
              controls: [],
              beddingConditionPct,
            },
          }
        : herd,
    ),
  };
}

function tick(state: FarmState): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed: SEED,
  }) as FarmState;
}

function feedlotWeight(state: FarmState): number {
  return (
    state.livestock.find((herd) => herd.speciesId === 'feedlot')?.avgWeightKg ??
    0
  );
}

describe('water outage refusal', () => {
  test('feed and water handlers refuse a persisted outage without mutating state', () => {
    const state = withOutage(buildStartingState(catalog), false);
    const before = state.ledger.postings.length;
    const feed = invoke('manage_livestock', state, {
      action: 'feed',
      herdId: 'H-001',
      inventoryLotId: 'L-002',
      quantityKg: 50,
    });
    expect(feed.code).toBe('WATER_EMPTY');
    expect(dataOf(feed)['enablingTool']).toBe('manage_water_ops');
    expect(feed.state).toBe(state);
    expect(feed.state.ledger.postings.length).toBe(before);

    const fill = invoke('manage_water', state, {
      herdId: 'H-001',
      quantityL: 100,
    });
    expect(fill.code).toBe('WATER_EMPTY');
    expect(dataOf(fill)['enablingTool']).toBe('manage_water_ops');
    expect(fill.state).toBe(state);
  });

  test('a cleared trough restores feeding and leaves the intake penalty intact', () => {
    const state = withOutage(buildStartingState(catalog), true);
    const feed = invoke('manage_livestock', state, {
      action: 'feed',
      herdId: 'H-001',
      inventoryLotId: 'L-002',
      quantityKg: 50,
    });
    expect(feed.code).toBe('OK');
    expect(
      heatIntakeFactor({ tMaxC: 35 }) -
        heatIntakeFactor({ tMaxC: 35, waterAvailable: false }),
    ).toBeCloseTo(0.1, 3);
  });
});

describe('pen-condition gain authority', () => {
  test('state-derived band and factor never reward a dirty or frozen pen', () => {
    const clean: Pick<HerdState, 'predation'> = {
      predation: { events: [], controls: [], beddingConditionPct: 95 },
    };
    const muddy: Pick<HerdState, 'predation'> = {
      predation: { events: [], controls: [], beddingConditionPct: 40 },
    };
    expect(penConditionBand(clean)).toBe('clean');
    expect(penConditionGainFactor(clean)).toBe(1);
    expect(penConditionBand(muddy)).toBe('muddy');
    expect(penConditionGainFactor(muddy)).toBeLessThan(1);
    expect(penConditionBand(muddy, -5)).toBe('frozen');
    expect(penConditionGainFactor(muddy, -5)).toBeLessThan(
      penConditionGainFactor(muddy, 10),
    );
  });

  test('advanceHerdForTick applies the factor to feedlot gain and observation publishes the band', () => {
    const clean = feedlotState(95);
    const muddy = feedlotState(40);
    expect(feedlotWeight(tick(muddy))).toBeLessThan(feedlotWeight(tick(clean)));

    const observed = buildObservation(muddy, { seed: SEED });
    const row = observed.herds.find((herd) => herd.speciesId === 'feedlot');
    expect(row).toBeDefined();
    expect(['clean', 'wet', 'muddy', 'frozen']).toContain(
      (row as { penConditionBand?: string }).penConditionBand ?? '',
    );
    expect((row as { penConditionBand?: string }).penConditionBand).not.toBe(
      'clean',
    );
  });
});
