/** Regressions for the agent-readiness v6 bin-and-silo steward findings (F-01..F-07). */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { advanceStoredCropQuality } from '../../src/farmbench/engine/crop-quality.ts';
import { createMarketSystem } from '../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  BIN_PREP_COST_CENTS,
  binPrepSpoilageMultiplier,
} from '../../src/farmbench/engine/storage-logistics.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-bin-silo-steward]]
const catalog = await loadCatalogBundle();

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed: 'v6-bin-silo-steward' });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function cornLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'L-V6-CORN',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 460_000,
    moisturePct: 15,
    grade: 'US No. 1',
    ...overrides,
  } as FarmState['inventory'][number];
}

function sunflowerLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'L-V6-SF',
    productId: 'sunflower',
    quantity: 3_000,
    unit: 'lb',
    valueCents: 75_000,
    moisturePct: 8,
    grade: 'US No. 1',
    ...overrides,
  } as FarmState['inventory'][number];
}

function baseWith(lots: readonly FarmState['inventory'][number][]) {
  const base = buildStartingState(catalog);
  return { ...base, inventory: [...lots] };
}

describe('F-01 pest-contamination gate protects every sale outlet', () => {
  function contaminatedSpotState(): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      inventory: [
        cornLot({
          pestContaminated: true,
          storageStructureId: 'grain_bin_hopper',
        }),
      ],
    };
  }

  test('sell_spot refuses a pest-contaminated lot and names the bait recovery', () => {
    const before = contaminatedSpotState();
    const result = invoke('sell_spot', before, {
      crop: 'corn',
      quantity: 1_000,
      lotId: 'L-V6-CORN',
    });
    expect(result.code).toBe('PEST_CONTAMINATED_LOT');
    expect(data(result)['enablingTool']).toBe('manage_storage');
    expect(result.state).toBe(before);
  });

  test('sell_direct and settle_elevator refuse through the shared guard', () => {
    const before = contaminatedSpotState();
    const direct = invoke('sell_direct', before, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 1_000,
      lotId: 'L-V6-CORN',
    });
    expect(direct.code).toBe('PEST_CONTAMINATED_LOT');
    expect(data(direct)['enablingTool']).toBe('manage_storage');
    expect(direct.state).toBe(before);

    const elevatorState: FarmState = {
      ...before,
      inventory: [
        cornLot({
          pestContaminated: true,
          storageStructureId: 'elevator',
        }),
      ],
    };
    const elevator = invoke('settle_elevator', elevatorState, {
      lotId: 'L-V6-CORN',
    });
    expect(elevator.code).toBe('PEST_CONTAMINATED_LOT');
    expect(data(elevator)['enablingTool']).toBe('manage_storage');
  });

  test('a clean lot still sells; a paid bait clears the contamination', () => {
    const clean = baseWith([
      cornLot({ storageStructureId: 'elevator' }),
    ]);
    const sold = invoke('sell_spot', clean, {
      crop: 'corn',
      quantity: 1_000,
      lotId: 'L-V6-CORN',
    });
    expect(sold.code).toBe('OK');

    const before = contaminatedSpotState();
    const baited = invoke('manage_storage', before, {
      action: 'bait',
      structureId: 'grain_bin_hopper',
    });
    expect(baited.code).toBe('OK');
    const afterBait = invoke('sell_direct', baited.state, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 500,
      lotId: 'L-V6-CORN',
    });
    expect(afterBait.code).toBe('OK');
  });
});

describe('F-02 the storage invariant accepts pounds oilseed lots', () => {
  test('a wet sunflower lot in a bushel bin passes the invariant', () => {
    const state = baseWith([
      sunflowerLot({
        quantity: 3_000,
        moisturePct: 20,
        storageStructureId: 'grain_bin_hopper',
        wetHoldingHours: 2,
        wetHoldingLimitHours: 24,
        storageQuality: {
          cropId: 'sunflower',
          handlingClass: 'oilseed',
          storability: 0.6,
          storageLossPct: 0,
          storedYearIndex: 0,
          storedDay: 1,
        },
      }),
    ]);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('store_grain on a 3,000 lb sunflower lot passes the dispatcher invariant', () => {
    const state = baseWith([sunflowerLot({ quantity: 3_000 })]);
    const stored = invoke('store_grain', state, {
      lotId: 'L-V6-SF',
      structureId: 'grain_bin_hopper',
    });
    expect(stored.code).toBe('OK');
    expect(() => assertStateInvariants(stored.state)).not.toThrow();
    expect(
      stored.state.inventory.find((lot) => lot.id === 'L-V6-SF')
        ?.storageStructureId,
    ).toBe('grain_bin_hopper');
  });

  test('negative: a non-oilseed lb lot in a bu bin still throws; bad wet clocks still throw', () => {
    const nonOilseed = baseWith([
      sunflowerLot({
        productId: 'pumpkin',
        quantity: 3_000,
        storageStructureId: 'grain_bin_hopper',
      }),
    ]);
    expect(() => assertStateInvariants(nonOilseed)).toThrow(TypeError);

    const badClock = baseWith([
      sunflowerLot({
        quantity: 3_000,
        moisturePct: 20,
        storageStructureId: 'grain_bin_hopper',
        wetHoldingHours: Number.NaN,
        wetHoldingLimitHours: 24,
      }),
    ]);
    expect(() => assertStateInvariants(badClock)).toThrow(TypeError);
  });
});

describe('F-04 bin-prep freshness survives the year boundary', () => {
  test('multiplier and remaining days hold across the boundary inside 180 d', () => {
    const structure = {
      lastBinPrepYearIndex: 0,
      lastBinPrepDay: 300,
      binBaited: true,
      capacity: 1_000,
    };
    const clock = { yearIndex: 1, day: 10 };
    expect(binPrepSpoilageMultiplier(structure, clock, 500)).toBeCloseTo(
      0.45,
      6,
    );
    expect(
      binPrepSpoilageMultiplier(structure, { yearIndex: 1, day: 200 }),
    ).toBe(1);
  });

  test('prep_bin on a stale or re-armed same-year bin charges again', () => {
    const base = buildStartingState(catalog);
    const first = invoke('manage_storage', base, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    expect(first.code).toBe('OK');
    expect(data(first)['costCents']).toBe(BIN_PREP_COST_CENTS);

    // Same-day identical ritual is the idempotent path.
    const repeat = invoke('manage_storage', first.state, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    expect(data(repeat)['alreadyPrepped']).toBe(true);
    expect(data(repeat)['costCents']).toBe(0);

    // Bait upgrade on the same bin later in the year must be allowed.
    const later: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: first.state.clock.day + 1 },
    };
    const upgraded = invoke('manage_storage', later, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      baited: true,
    });
    expect(upgraded.code).toBe('OK');
    expect(data(upgraded)['costCents']).toBe(BIN_PREP_COST_CENTS);
    const stamped = upgraded.state.structures.find(
      (structure) => structure.id === 'grain_bin_hopper',
    );
    expect(stamped?.binBaited).toBe(true);
  });
});

describe('F-05 move enforces oilseed capacity on the bushel basis', () => {
  test('3,000 lb (100 bu) moves into a 1,000 bu bin; 60,000 lb (2,000 bu) is refused', () => {
    const base = buildStartingState(catalog);
    const light: FarmState = {
      ...base,
      inventory: [
        sunflowerLot({
          quantity: 3_000,
          storageStructureId: 'grain_bin_hopper',
        }),
      ],
      structures: [
        ...base.structures,
        {
          id: 'BIN-SECOND',
          name: 'Second bin',
          capacity: 1_000,
          capacityUnit: 'bu',
          condition: 80,
          resaleValueCents: 1_000,
        } as FarmState['structures'][number],
      ],
    };
    const ok = invoke('manage_storage', light, {
      action: 'move',
      lotId: 'L-V6-SF',
      structureId: 'BIN-SECOND',
    });
    expect(ok.code).toBe('OK');
    expect(data(ok)['moved']).toBe(true);
    expect(data(ok)['storedBushels']).toBeCloseTo(100, 6);
    expect(() => assertStateInvariants(ok.state)).not.toThrow();

    const heavy: FarmState = {
      ...light,
      inventory: [
        sunflowerLot({
          quantity: 60_000,
          storageStructureId: 'grain_bin_hopper',
        }),
      ],
    };
    const refused = invoke('manage_storage', heavy, {
      action: 'move',
      lotId: 'L-V6-SF',
      structureId: 'BIN-SECOND',
    });
    expect(refused.code).toBe('UNSAFE_STORAGE');
    expect(data(refused)['capacityShortfallBu']).toBeCloseTo(1_000, 6);
  });
});

describe('F-06 get_bin_safety_status uses the provisional warm-grain assumption', () => {
  test('an unmeasured lot labels the provisional assumption and a reading wins', () => {
    const base = baseWith([
      cornLot({ storageStructureId: 'grain_bin_hopper' }),
    ]);
    const unmeasured = invoke('get_bin_safety_status', base, {});
    const unmeasuredLot = (
      data(unmeasured)['lots'] as readonly Record<string, unknown>[]
    )[0];
    expect(unmeasuredLot?.['grainTemperatureSource']).toBe(
      'provisional_assumption',
    );
    expect(unmeasuredLot?.['grainTemperatureC']).toBe(20);

    const measuredState: FarmState = {
      ...base,
      inventory: [
        cornLot({
          storageStructureId: 'grain_bin_hopper',
          grainTemperatureC: 12,
        }),
      ],
    };
    const measured = invoke('get_bin_safety_status', measuredState, {});
    const measuredLot = (
      data(measured)['lots'] as readonly Record<string, unknown>[]
    )[0];
    expect(measuredLot?.['grainTemperatureSource']).toBe('lot_reading');
    expect(measuredLot?.['grainTemperatureC']).toBe(12);
  });
});

describe('F-07 wet barley is shrunk once per Night', () => {
  test('the crop-quality sweep records the loss without debiting quantity', () => {
    const lot = {
      id: 'L-V6-BARLEY',
      productId: 'barley',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 450_000,
      grade: 'US No. 1',
      moisturePct: 18,
      storageQuality: {
        cropId: 'barley',
        handlingClass: 'grain',
        storability: 0.4,
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
      },
    } as FarmState['inventory'][number];
    const base = buildStartingState(catalog);
    const clock = clockAtTick((20 - 1) * 4 + 3);
    const afterSweep = advanceStoredCropQuality([lot], clock, []);
    expect(afterSweep[0]?.quantity).toBe(1_000);
    expect(afterSweep[0]?.valueCents).toBe(450_000);
    expect(afterSweep[0]?.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(
      0,
    );

    const nightState: FarmState = {
      ...base,
      clock: { ...clock, phase: 'night' },
      inventory: [{ ...lot, storageStructureId: 'grain_bin_hopper' }],
    };
    // Real Night order: agronomy's storability sweep runs before the market
    // Night grain-shrink pass. The sweep may only record the loss, never debit
    // quantity a second time.
    const afterAgronomy: FarmState = {
      ...nightState,
      inventory: advanceStoredCropQuality(
        nightState.inventory,
        nightState.clock,
        nightState.structures,
        nightState,
      ),
    };
    expect(afterAgronomy.inventory[0]?.quantity).toBe(1_000);
    const afterNight = createMarketSystem(catalog.grainHandling).run(
      afterAgronomy,
      { completedClock: afterAgronomy.clock, seed: 'v6-barley-night' },
    ) as FarmState;
    expect(afterNight.inventory[0]?.quantity).toBeLessThan(1_000);
    expect(() => assertStateInvariants(afterNight)).not.toThrow();
  });
});
