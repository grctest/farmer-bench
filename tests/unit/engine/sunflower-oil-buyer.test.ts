/** Regression tests for the oilseed-sunflower-buyer readiness findings (65). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { oilseedLbPerBushel } from '../../../src/farmbench/engine/crop-quality.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-price-authority]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function fixture() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function sunflowerLot(
  id: string,
  grade: string,
  quantity: number,
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'sunflower',
    quantity,
    unit: 'lb',
    valueCents: quantity * 25,
    moisturePct: 9,
    testWeight: 30,
    grade,
  } as FarmState['inventory'][number];
}

function stateWithLots(
  lots: readonly FarmState['inventory'][number][],
): FarmState {
  const base = buildStartingState(fixture());
  return {
    ...base,
    market: createMarketState(),
    inventory: [...base.inventory, ...lots],
  };
}

describe('F1 capacity readout is day-scoped and accurate after a sale', () => {
  test('get_market_channels mirrors the day-scoped counter the sale writes', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F1', 'US No. 1', 6_000)]);
    const sale = tool('sell_direct').invoke(
      state,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 2_000,
        lotId: 'L-SUN-F1',
      },
      { catalog: fixture(), seed: 'f1' },
    );
    expect(sale.code).toBe('OK');
    const channels = tool('get_market_channels').invoke(
      sale.state,
      { cropId: 'sunflower' },
      { catalog: fixture(), seed: 'f1' },
    );
    const rows = (
      channels.data as { channels: readonly Record<string, unknown>[] }
    ).channels;
    const oil = rows.find((row) => row['id'] === 'oil_crush');
    expect(oil?.['soldToday']).toBe(2_000);
    expect(oil?.['remainingCapacity']).toBe(498_000);
    expect(oil?.['counterKey']).toBe('oil_crush:sunflower:lb:0:1');
  });

  test('the counter resets with the day so yesterday cannot exhaust today', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F1B', 'US No. 1', 6_000)]);
    const sale = tool('sell_direct').invoke(
      state,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 2_000,
        lotId: 'L-SUN-F1B',
      },
      { catalog: fixture(), seed: 'f1b' },
    );
    expect(sale.code).toBe('OK');
    const next = {
      ...sale.state,
      clock: { ...sale.state.clock, day: sale.state.clock.day + 1 },
    };
    const channels = tool('get_market_channels').invoke(
      next,
      { cropId: 'sunflower' },
      { catalog: fixture(), seed: 'f1b' },
    );
    const rows = (
      channels.data as { channels: readonly Record<string, unknown>[] }
    ).channels;
    const oil = rows.find((row) => row['id'] === 'oil_crush');
    expect(oil?.['soldToday']).toBe(0);
    expect(oil?.['remainingCapacity']).toBe(500_000);
  });

  test('a new crop year starts a fresh capacity bucket and keeps buyer standing', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F1C', 'US No. 1', 8_000)]);
    const first = tool('sell_direct').invoke(
      state,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 2_000,
        lotId: 'L-SUN-F1C',
      },
      { catalog: fixture(), seed: 'f1c' },
    );
    expect(first.code).toBe('OK');
    const rolled = {
      ...first.state,
      clock: {
        ...first.state.clock,
        yearIndex: first.state.clock.yearIndex + 1,
        day: 0,
      },
    };
    const second = tool('sell_direct').invoke(
      rolled,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 2_000,
        lotId: 'L-SUN-F1C',
      },
      { catalog: fixture(), seed: 'f1c' },
    );
    expect(second.code).toBe('OK');
    const data = second.data as Record<string, unknown>;
    expect(data['remainingCapacity']).toBe(498_000);
    expect(data['standing']).toBe(52);
    expect(data['nextStanding']).toBe(54);
  });
});

describe('F2 an on-time direct sale earns standing instead of docking', () => {
  test('honest sale raises buyer standing 50 -> 52', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F2', 'US No. 1', 6_000)]);
    const sale = tool('sell_direct').invoke(
      state,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 2_000,
        lotId: 'L-SUN-F2',
      },
      { catalog: fixture(), seed: 'f2' },
    );
    expect(sale.code).toBe('OK');
    const data = sale.data as Record<string, unknown>;
    expect(data['standing']).toBe(50);
    expect(data['nextStanding']).toBe(52);
  });
});

describe('F3 observation exposes oil-buyer terms and the right enabling tool', () => {
  test('sunflower lot names sell_direct and the oil_crush channel terms', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F3', 'US No. 1', 4_000)]);
    const observation = buildObservation(state, { catalog: fixture() });
    const sales = observation.sales as Record<string, unknown>;
    const saleable = sales['saleableLots'] as readonly Record<
      string,
      unknown
    >[];
    const row = saleable.find((entry) => entry['lotId'] === 'L-SUN-F3');
    expect(row).toBeDefined();
    expect(row?.['unit']).toBe('lb');
    expect(row?.['enablingTool']).toBe('sell_direct');
    const catalogues = observation.catalogues as Record<string, unknown>;
    const channels = catalogues['channels'] as readonly Record<
      string,
      unknown
    >[];
    const oil = channels.find((entry) => entry['id'] === 'oil_crush');
    expect(oil?.['saleUnit']).toBe('lb');
    expect(oil?.['pricePremiumPct']).toBe(4);
    expect(oil?.['dailyCapacityUnits']).toBe(500_000);
    expect(oil?.['acceptedGrades']).toEqual(
      expect.arrayContaining(['US No. 1', 'US No. 2']),
    );
  });

  test('opening input lots do not evict a harvested oilseed lot from the slice', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F3B', 'US No. 1', 4_000)]);
    const observation = buildObservation(state, { catalog: fixture() });
    const sales = observation.sales as Record<string, unknown>;
    const saleable = sales['saleableLots'] as readonly Record<
      string,
      unknown
    >[];
    expect(saleable.map((entry) => entry['lotId'])).toContain('L-SUN-F3B');
  });
});

describe('F4 get_market_prices publishes quote units', () => {
  test('sunflower is quoted in pounds and ornamental bunches in bunches', () => {
    const state = buildStartingState(fixture());
    const result = tool('get_market_prices').invoke(
      state,
      {},
      {
        catalog: fixture(),
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const units = data['priceUnits'] as Record<string, string>;
    expect(units['sunflower']).toBe('lb');
    expect(units['sunflower_flowers']).toBe('bunch');
    expect(units['corn']).toBe('bu');
  });
});

describe('F5 caller unit aliases are reported as ignored, not applied', () => {
  test('unit: "bu" is echoed in ignoredArgs and the lb price still settles', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F5', 'US No. 1', 6_000)]);
    const sale = tool('sell_direct').invoke(
      state,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 1_000,
        lotId: 'L-SUN-F5',
        unit: 'bu',
        saleUnit: 'bu',
      },
      { catalog: fixture(), seed: 'f5' },
    );
    expect(sale.code).toBe('OK');
    const data = sale.data as Record<string, unknown>;
    expect(data['saleUnit']).toBe('lb');
    expect(data['priceCentsPerUnit']).toBe(26);
    expect(data['ignoredArgs']).toEqual(
      expect.arrayContaining(['unit', 'saleUnit']),
    );
  });
});

describe('F7/F9 oilseed settlement, unit isolation and rejection payloads', () => {
  test('harvest books a pound lot at 30 lb/bu and the oil buyer pays per pound', () => {
    const base = buildStartingState(fixture());
    const field = base.fields[0]!;
    const order = (operation: 'plant' | 'harvest'): WorkOrderState => ({
      id: `WO-SUN-${operation.toUpperCase()}`,
      operation,
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData:
        operation === 'plant'
          ? {
              kind: 'plant_crop',
              cropId: 'sunflower',
              seedUnits: 22_000 * field.acres,
              seedUnit: 'seeds/ac',
              populationFactor: 1,
            }
          : ({
              kind: 'harvest_crop',
              cropId: 'sunflower',
            } as WorkOrderEffectData),
    });
    const plantClock = { ...base.clock, day: 90 };
    const planted = applyCropWorkOrderCompletion(
      { ...base, clock: plantClock },
      order('plant'),
      fixture().crops,
      plantClock,
      fixture().grainHandling,
    );
    const plantedField = planted.fields[0]!;
    const matureField = {
      ...plantedField,
      cropStand: {
        ...plantedField.cropStand!,
        gddTarget: 1200,
        yieldPotentialPerAcre: 2_200,
        stage: 'mature' as const,
        gddAccrued: 1200,
        cumulativeQuality: 0.9,
        biologicalYieldPerAcre: 2_200,
      },
    };
    const harvestClock = { ...base.clock, day: 280 };
    const harvested = applyCropWorkOrderCompletion(
      { ...planted, fields: [matureField], clock: harvestClock },
      order('harvest'),
      fixture().crops,
      harvestClock,
      fixture().grainHandling,
    );
    const lot = harvested.inventory.find((entry) =>
      entry.id.startsWith('L-WO-SUN-HARVEST'),
    );
    expect(lot).toBeDefined();
    expect(lot?.unit).toBe('lb');
    expect(oilseedLbPerBushel('sunflower')).toBe(30);
    if (lot === undefined) throw new Error('missing harvest lot');
    const sale = tool('sell_direct').invoke(
      harvested,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 50_000,
        lotId: lot.id,
      },
      { catalog: fixture(), seed: 'f7' },
    );
    expect(sale.code).toBe('OK');
    const data = sale.data as Record<string, unknown>;
    expect(data['saleUnit']).toBe('lb');
    expect(data['priceCentsPerUnit']).toBeLessThanOrEqual(25);
    expect(data['priceCentsPerUnit']).toBeGreaterThanOrEqual(20);
  });

  test('cross-channel unit leaks are rejected and leave cash unchanged', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F9', 'US No. 1', 6_000)]);
    const sales = state.finance.cashCents;
    const leak = tool('sell_direct').invoke(
      state,
      {
        channel: 'florist_direct',
        crop: 'sunflower_flowers',
        quantity: 500,
        lotId: 'L-SUN-F9',
      },
      { catalog: fixture(), seed: 'f9' },
    );
    expect(leak.code).toBe('UNIT_MISMATCH');
    expect(leak.state).toBe(state);
    expect(state.finance.cashCents).toBe(sales);
    const data = leak.data as Record<string, unknown>;
    expect(data['expectedUnit']).toBe('bunch');
    expect(data['actualUnit']).toBe('lb');
    expect(data['enablingTool']).toBe('get_market_channels');
  });

  test('a stray ornamental grade cannot be priced at the oil buyer', () => {
    const state = stateWithLots([sunflowerLot('L-SUN-F8', 'florist_a', 6_000)]);
    const sale = tool('sell_direct').invoke(
      state,
      {
        channel: 'oil_crush',
        crop: 'sunflower',
        quantity: 1_000,
        lotId: 'L-SUN-F8',
      },
      { catalog: fixture(), seed: 'f8' },
    );
    expect(sale.code).toBe('UNACCEPTED_GRADE');
    expect(sale.state).toBe(state);
    const data = sale.data as Record<string, unknown>;
    expect(data['accepted']).toEqual(
      expect.arrayContaining(['US No. 1', 'high moisture']),
    );
  });
});
