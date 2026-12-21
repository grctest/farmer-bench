/**
 * ROOT-STORAGE-QUALITY outlets: the lot's persisted storage quality must reach
 * every consumer instead of being dropped or re-derived from a flat assumption.
 *
 * Covers the six outlet seams: Night loss persistence, haul receipt carry-over,
 * direct-sale grade, elevator risk readout, spot risk context and storage-status
 * grain temperature.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  effectiveGradeForLot,
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
} from '../../../src/farmbench/engine/drying.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { sellSpotLot } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-storage-quality-outlets]]
const catalog = await loadCatalogBundle();
// Loaded after the registry's module graph is initialized: a static import
// would evaluate crop-haul before elevator and trip a pre-existing
// manure-storage/elevator initialization cycle.
const { applyHaulWorkOrder, haulReceiptLotId } = await import(
  '../../../src/farmbench/engine/crop-haul.ts'
);
const SEED = 'enh-storage-quality-outlets';

type QualityLot = FarmState['inventory'][number] & {
  readonly aerationEquilibriumTargetPct?: number;
  readonly aerationEquilibriumStamp?: {
    readonly cropId: string;
    readonly moisturePct?: number;
    readonly grainTemperatureC?: number;
    readonly airTemperatureC: number;
    readonly relativeHumidityPct: number;
  };
  readonly heatDamageShare?: number;
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter(
        (candidate) => candidate.productId !== lot.productId,
      ),
      lot,
    ],
  };
}

function cornLot(overrides: Partial<QualityLot> = {}): QualityLot {
  return {
    id: 'L-Q',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 600_000,
    grade: 'US No. 1',
    moisturePct: 16,
    storageStructureId: 'grain_bin_hopper',
    grainTemperatureC: 20,
    wetHoldingHours: 0,
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      storedYearIndex: 0,
      storedDay: 50,
      storageLossPct: 0,
    },
    ...overrides,
  };
}

function nightOnce(state: FarmState): FarmState {
  return createMarketSystem().run(state, {
    completedClock: state.clock,
    seed: SEED,
  }) as FarmState;
}

function haulToElevator(
  state: FarmState,
  orderId: string,
  lotId: string,
  bushels: number,
): FarmState {
  const order = { id: orderId, machineId: null } as WorkOrderState;
  return applyHaulWorkOrder(
    state,
    order,
    { kind: 'haul_grain', lotId, bushels, dest: 'elevator' },
    state.clock,
  );
}

describe('storage quality outlets', () => {
  test('Night storage loss is persisted on the lot and prices the next sale lower', () => {
    const base = baseState();
    const state = withLot(
      {
        ...base,
        clock: {
          ...base.clock,
          yearIndex: 0,
          day: 50,
          phase: 'night' as const,
        },
        runConfig: { rulesetId: 'realism_v1' },
      },
      cornLot({
        moisturePct: 17,
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          storedYearIndex: 0,
          storedDay: 50,
          storageLossPct: 0,
        },
      }),
    );
    const beforeLot = state.inventory.find((lot) => lot.id === 'L-Q');
    if (beforeLot === undefined) throw new Error('lot missing before Night');
    // One fixed, state-derived quote on both sales so the only difference is
    // the grain the Night removed, not a market price step.
    const beforeSale = sellSpotLot(
      state,
      'L-Q',
      'corn',
      beforeLot.quantity,
      500,
      state.clock,
      0,
      beforeLot.quantity,
      'Night loss probe',
      'cash',
      false,
      true,
    );

    const after = nightOnce(state);
    const afterLot = after.inventory.find((lot) => lot.id === 'L-Q');
    if (afterLot === undefined) throw new Error('lot vanished in the Night');
    // The Night's physical shrink is written back to the lot's own record
    // instead of leaving the persisted loss at zero for downstream outlets.
    expect(afterLot.quantity).toBeLessThan(beforeLot.quantity);
    expect(afterLot.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(0);

    const afterQuantity = Math.floor(afterLot.quantity);
    const afterSale = sellSpotLot(
      after,
      'L-Q',
      'corn',
      afterQuantity,
      500,
      after.clock,
      0,
      afterQuantity,
      'Night loss probe',
      'cash',
      false,
      true,
    );
    // Less grain remains after the priced loss, so the same quote pays less.
    expect(afterSale.grossRevenueCents).toBeLessThan(
      beforeSale.grossRevenueCents,
    );
  });

  test('an overheated hauled lot keeps its heat stamp and settles as damaged at the elevator', () => {
    const base = baseState();
    const clock = {
      ...base.clock,
      yearIndex: 0,
      day: 60,
      phase: 'morning' as const,
    };
    const hotSource = cornLot({
      id: 'L-HAUL-HOT',
      moisturePct: 18,
      grainTemperatureC: 40,
      wetHoldingHours: 24,
      heatDamageApplied: { tempC: 80, share: 0.2, moisturePct: 20 },
      heatDamageShare: 0.2,
      aerationEquilibriumTargetPct: 18,
    });
    const cleanSource = cornLot({
      id: 'L-HAUL-CLEAN',
      moisturePct: 18,
      grainTemperatureC: 20,
      wetHoldingHours: 24,
    });
    const hotState = haulToElevator(
      { ...base, clock, inventory: [hotSource] },
      'WO-HAUL-HOT',
      'L-HAUL-HOT',
      500,
    );
    const cleanState = haulToElevator(
      { ...base, clock, inventory: [cleanSource] },
      'WO-HAUL-CLEAN',
      'L-HAUL-CLEAN',
      500,
    );
    const hotId = haulReceiptLotId('WO-HAUL-HOT');
    const cleanId = haulReceiptLotId('WO-HAUL-CLEAN');
    const hotReceived = hotState.inventory.find((lot) => lot.id === hotId) as
      | QualityLot
      | undefined;
    const cleanReceived = cleanState.inventory.find(
      (lot) => lot.id === cleanId,
    );
    if (hotReceived === undefined || cleanReceived === undefined) {
      throw new Error('haul receipt lot missing');
    }
    // The receipt is the same physical grain: heat damage, bin temperature and
    // the aeration approach ride the haul instead of resetting to clean.
    expect(hotReceived.heatDamageApplied).toEqual(hotSource.heatDamageApplied);
    expect(hotReceived.heatDamageShare).toBe(0.2);
    expect(hotReceived.grainTemperatureC).toBe(40);
    expect(hotReceived.aerationEquilibriumTargetPct).toBe(18);
    expect(cleanReceived.heatDamageApplied).toBeUndefined();

    const hotSettlement = invoke('settle_elevator', hotState, { lotId: hotId });
    const cleanSettlement = invoke('settle_elevator', cleanState, {
      lotId: cleanId,
    });
    expect(hotSettlement.code).toBe('OK');
    expect(cleanSettlement.code).toBe('OK');
    // The carried grain temperature feeds the shared sale-grade gate: the hot
    // overheated receipt grades sample and pays less than the cool control.
    expect(data(hotSettlement)['grade']).toBe('sample');
    expect(data(cleanSettlement)['grade']).not.toBe('sample');
    expect(data(hotSettlement)['revenueCents'] as number).toBeLessThan(
      data(cleanSettlement)['revenueCents'] as number,
    );
  });

  test('direct-sale grade equals effectiveGradeForLot', () => {
    const base = baseState();
    const lot = cornLot({ bruisePct: 10, moisturePct: 14 });
    const state = {
      ...base,
      clock: {
        ...base.clock,
        yearIndex: 0,
        day: 50,
        phase: 'morning' as const,
      },
      inventory: [lot],
    };
    // Bruised grain is US No. 2 under the shared gate; the old local 20 C
    // re-derivation ignored the bruise ceiling and returned the lot label.
    expect(effectiveGradeForLot(lot)).toBe('US No. 2');
    const sale = invoke('sell_direct', state, {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 100,
      lotId: 'L-Q',
    });
    expect(sale.code).toBe('OK');
    expect(data(sale)['grade']).toBe(effectiveGradeForLot(lot));
  });

  test('spot risk includes the lot aeration equilibrium', () => {
    const base = baseState();
    const lot = cornLot({
      moisturePct: 20,
      grainTemperatureC: 30,
      wetHoldingHours: 10,
      aerationEquilibriumTargetPct: 14,
      aerationEquilibriumStamp: {
        cropId: 'corn',
        moisturePct: 20,
        grainTemperatureC: 30,
        airTemperatureC: 25,
        relativeHumidityPct: 55,
      },
    });
    const state = {
      ...base,
      clock: {
        ...base.clock,
        yearIndex: 0,
        day: 50,
        phase: 'morning' as const,
      },
      inventory: [lot],
    };
    const riskContext = mycotoxinRiskContextForLot(lot);
    expect(riskContext.equilibriumMoisturePct).toBe(14);
    const expectedRisk = Math.round(
      mycotoxinRiskIndex(20, 30, 10, riskContext),
    );
    const { equilibriumMoisturePct: _equilibrium, ...withoutContext } =
      riskContext;
    const withoutEquilibrium = Math.round(
      mycotoxinRiskIndex(20, 30, 10, withoutContext),
    );
    expect(expectedRisk).toBeLessThan(withoutEquilibrium);

    const sale = invoke('sell_spot', state, {
      crop: 'corn',
      lotId: 'L-Q',
      quantity: 100,
    });
    expect(sale.code).toBe('OK');
    expect(data(sale)['mycotoxinRisk']).toBe(expectedRisk);
  });

  test('elevator risk readout uses the lot bin temperature and shared context', () => {
    const base = baseState();
    const lot = cornLot({
      moisturePct: 18,
      grainTemperatureC: 40,
      wetHoldingHours: 12,
      aerationEquilibriumTargetPct: 14,
      storageStructureId: 'elevator',
    });
    const state = {
      ...base,
      clock: {
        ...base.clock,
        yearIndex: 0,
        day: 50,
        phase: 'morning' as const,
      },
      inventory: [lot],
    };
    const expectedRisk = Math.round(
      mycotoxinRiskIndex(
        18,
        lot.grainTemperatureC as number,
        12,
        mycotoxinRiskContextForLot(lot),
      ),
    );
    const neutralRisk = Math.round(mycotoxinRiskIndex(18, 20, 12, null));
    expect(expectedRisk).not.toBe(neutralRisk);

    const settlement = invoke('settle_elevator', state, { lotId: 'L-Q' });
    expect(settlement.code).toBe('OK');
    expect(data(settlement)['mycotoxinRisk']).toBe(expectedRisk);
  });

  test('storage status reports the lot grain temperature, not the air temperature', () => {
    const base = baseState();
    const lot = cornLot({
      moisturePct: 20,
      grainTemperatureC: 40,
      wetHoldingHours: 10,
      aerationEquilibriumTargetPct: 14,
    });
    const state = {
      ...base,
      clock: {
        ...base.clock,
        yearIndex: 0,
        day: 50,
        phase: 'morning' as const,
      },
      inventory: [lot],
    };
    const readout = invoke('get_storage_status', state, { lotId: 'L-Q' });
    expect(readout.code).toBe('OK');
    const lots = data(readout)['lots'] as readonly Record<string, unknown>[];
    const entry = lots.find((candidate) => candidate['lotId'] === 'L-Q');
    if (entry === undefined) throw new Error('storage status lot missing');
    const expectedRisk = Math.round(
      mycotoxinRiskIndex(20, 40, 10, mycotoxinRiskContextForLot(lot)),
    );
    expect(entry['mycotoxinRiskIndex']).toBe(expectedRisk);
  });
});
