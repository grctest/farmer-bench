import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  clearWetClockIfDry,
  effectiveGradeForLot,
} from '../../../src/farmbench/engine/drying.ts';
import {
  clearLinkedStorageFailure,
  failedStorageSpoilageFactor,
  infrastructureRegistrationCostCents,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  AUCTION_TRANSPORT_CENTS,
  structureResaleValueAtCondition,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import {
  sellSpotLot,
  spotQuoteForLot,
} from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { WORK_ORDER_OPERATIONS } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  binPrepFreshDaysRemaining,
  SILO_HEATING_LOSS_RATE_PER_DAY,
  siloHeatingLossBu,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import {
  findTool,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-grain-bin-and-silo]]
const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = {
  catalog,
  seed: 'equipment-grain-bin-and-silo',
};

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, context);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function grainLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-GRAIN',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 1_000_000,
    grade: 'US No. 1',
    ...overrides,
  };
}

function withLot(state: FarmState, lot: InventoryLotState): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

function withStructure(
  state: FarmState,
  id: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    structures: state.structures.map((structure) =>
      structure.id === id
        ? ({ ...structure, ...patch } as FarmState['structures'][number])
        : structure,
    ),
  };
}

function withFailedAsset(
  state: FarmState,
  id: string,
  kind: 'grain_bin' | 'silo',
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        assets: [
          ...(state.extendedSystems?.infrastructure?.assets ?? []),
          {
            id,
            kind,
            conditionPct: 40,
            dueDay: 160,
            repairCostCents: 10_000,
            failed: true,
          },
        ],
      },
    },
  };
}

function marketNight(state: FarmState): FarmState {
  return createMarketSystem(catalog.grainHandling).run(state, {
    completedClock: { ...state.clock, phase: 'night' },
    seed: 'grain-bin-night',
  }) as FarmState;
}

describe('GB-01 failed-storage spoilage is bin-scoped', () => {
  test('positive: only the linked failed asset prices its own structure', () => {
    const state = withFailedAsset(
      withStructure(base(), 'grain_bin_hopper', {
        infrastructureAssetId: 'hopper-asset',
      }),
      'silo-asset',
      'silo',
    );
    expect(failedStorageSpoilageFactor(state, 'grain_bin_hopper')).toBe(1);
    const failedHopper = withFailedAsset(
      withStructure(base(), 'grain_bin_hopper', {
        infrastructureAssetId: 'hopper-asset',
      }),
      'hopper-asset',
      'grain_bin',
    );
    expect(failedStorageSpoilageFactor(failedHopper, 'grain_bin_hopper')).toBe(
      1.25,
    );
  });

  test('negative: store_grain refuses a failed structure without mutation', () => {
    const state = withLot(
      withFailedAsset(
        withStructure(base(), 'grain_bin_hopper', {
          infrastructureAssetId: 'hopper-asset',
        }),
        'hopper-asset',
        'grain_bin',
      ),
      grainLot({ id: 'L-FAILED-BIN' }),
    );
    const before = state.inventory.find((lot) => lot.id === 'L-FAILED-BIN');
    const result = invoke('store_grain', state, {
      lotId: 'L-FAILED-BIN',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('STRUCTURE_FAILED');
    expect(dataOf(result)['enablingTool']).toBe('repair_infrastructure_asset');
    expect(result.state).toBe(state);
    expect(
      result.state.inventory.find((lot) => lot.id === 'L-FAILED-BIN')
        ?.storageStructureId,
    ).toBe(before?.storageStructureId);
  });
});

describe('GB-02 hopper-bin acquisition and priced infrastructure', () => {
  test('positive: rebuilding the hopper bin debits cash once and links an asset', () => {
    const sold = invoke('sell_structure', base(), {
      structureId: 'grain_bin_hopper',
    });
    expect(sold.code).toBe('OK');
    const costCents = infrastructureRegistrationCostCents('grain_bin');
    const beforeCash = sold.state.finance.cashCents;
    const built = invoke('build_structure', sold.state, {
      structureKind: 'grain_bin_hopper',
      capacityBu: 1_000,
    });
    expect(built.code).toBe('OK');
    const data = dataOf(built);
    expect(data['costCents']).toBe(costCents);
    const structure = built.state.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(structure?.capacityUnit).toBe('bu');
    expect(structure?.capacity).toBe(1_000);
    expect(
      built.state.extendedSystems?.infrastructure?.assets.some(
        (asset) => asset.id === structure?.infrastructureAssetId,
      ),
    ).toBe(true);
    expect(built.state.finance.cashCents).toBe(beforeCash - costCents);

    const second = invoke('build_structure', built.state, {
      structureKind: 'grain_bin_hopper',
      capacityBu: 1_000,
    });
    expect(second.code).toBe('OK');
    // A second hopper bin allocates the next free id instead of colliding
    // with or overwriting the first; the linked asset keeps its own id.
    const extra = second.state.structures.find(
      (item) => item.id === 'grain_bin_hopper_2',
    );
    expect(extra?.capacityUnit).toBe('bu');
    expect(extra?.infrastructureAssetId).toBe('grain-bin-hopper-2');
    expect(
      second.state.structures.filter((item) => item.id === 'grain_bin_hopper'),
    ).toHaveLength(1);
    expect(
      second.state.extendedSystems?.infrastructure?.assets.some(
        (asset) => asset.id === 'grain-bin-hopper-2',
      ),
    ).toBe(true);
    // Fixed structures (barn) still refuse a duplicate id.
    const barn = invoke('build_structure', sold.state, {
      structureKind: 'barn',
      sqFt: 2_000,
    });
    const barnDuplicate = invoke('build_structure', barn.state, {
      structureKind: 'barn',
      sqFt: 2_000,
    });
    expect(barnDuplicate.code).toBe('DUPLICATE_STRUCTURE');
    expect(barnDuplicate.state).toBe(barn.state);
  });

  test('negative: infrastructure registration with no cash is refused', () => {
    const state = base();
    const broke: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 0 },
    };
    const result = invoke('register_infrastructure_asset', broke, {
      kind: 'silo',
    });
    expect(result.code).toBe('INSUFFICIENT_CASH');
    expect(result.state).toBe(broke);
    expect(
      result.state.extendedSystems?.infrastructure?.assets.length ?? 0,
    ).toBe(state.extendedSystems?.infrastructure?.assets.length ?? 0);
  });
});

describe('GB-03 drying and aeration clear the wet clock', () => {
  test('positive: drying a wet lot below the catalog safe ceiling clears both fields', () => {
    const wet = grainLot({
      moisturePct: 22,
      wetHoldingHours: 30,
      wetHoldingLimitHours: 48,
    });
    const dried = clearWetClockIfDry(wet, 14);
    expect(dried.wetHoldingHours).toBeUndefined();
    expect(dried.wetHoldingLimitHours).toBeUndefined();
    const kept = clearWetClockIfDry(wet, 16);
    expect(kept.wetHoldingHours).toBe(30);
    expect(kept.wetHoldingLimitHours).toBe(48);
  });

  test('negative: a dry lot with a live wet clock fails state invariants', () => {
    const state = withLot(
      base(),
      grainLot({
        moisturePct: 14,
        wetHoldingHours: 30,
        wetHoldingLimitHours: 48,
      }),
    );
    expect(() => assertStateInvariants(state)).toThrow(/wet-holding clock/);
    const clean = withLot(
      base(),
      grainLot({
        moisturePct: 14,
        wetHoldingHours: 0,
        wetHoldingLimitHours: 48,
      }),
    );
    expect(() => assertStateInvariants(clean)).toThrow(/wet-holding clock/);
  });
});

describe('GB-04 silo heating prices real bushel loss', () => {
  test('positive: a warm wet lot shrinks more than an otherwise identical cool lot', () => {
    const wet = withLot(
      base(),
      grainLot({
        id: 'L-HOT',
        storageStructureId: 'grain_bin_hopper',
        moisturePct: 22,
        wetHoldingHours: 60,
        wetHoldingLimitHours: 48,
        quantity: 10_000,
        valueCents: 1_000_000,
        grainTemperatureC: 25,
      }),
    );
    const cool = withLot(
      base(),
      grainLot({
        id: 'L-COOL',
        storageStructureId: 'grain_bin_hopper',
        moisturePct: 14,
        quantity: 10_000,
        valueCents: 1_000_000,
      }),
    );
    const hotAfter = marketNight(wet).inventory.find(
      (lot) => lot.id === 'L-HOT',
    );
    const coolAfter = marketNight(cool).inventory.find(
      (lot) => lot.id === 'L-COOL',
    );
    expect(hotAfter?.quantity ?? 0).toBeLessThan(coolAfter?.quantity ?? 0);
    expect(
      marketNight(wet).notices.some((notice) => notice.code === 'SILO_HEATING'),
    ).toBe(true);
    expect(siloHeatingLossBu(10_000, 1, SILO_HEATING_LOSS_RATE_PER_DAY)).toBe(
      20,
    );
  });

  test('negative: an unmeasured lot uses the published 20 C provisional and does not fire heating', () => {
    const unmeasured = withLot(
      base(),
      grainLot({
        id: 'L-NO-TEMP',
        storageStructureId: 'grain_bin_hopper',
        moisturePct: 22,
        wetHoldingHours: 60,
        wetHoldingLimitHours: 48,
      }),
    );
    expect(
      marketNight(unmeasured).notices.some(
        (notice) => notice.code === 'SILO_HEATING',
      ),
    ).toBe(false);
  });

  test('negative: a dry lot does not take a heating loss', () => {
    const dry = withLot(
      base(),
      grainLot({
        id: 'L-DRY',
        storageStructureId: 'grain_bin_hopper',
        moisturePct: 14,
        quantity: 10_000,
        valueCents: 1_000_000,
      }),
    );
    expect(
      marketNight(dry).notices.some((notice) => notice.code === 'SILO_HEATING'),
    ).toBe(false);
    expect(
      siloHeatingLossBu(10_000, 1, SILO_HEATING_LOSS_RATE_PER_DAY, 1),
    ).toBeGreaterThan(0);
  });
});

describe('GB-05 universal sample-grade gate', () => {
  test('positive: a suspect lot settles at sample grade through the spot engine path', () => {
    const suspect = grainLot({
      id: 'L-SUSPECT',
      moisturePct: 22,
      wetHoldingHours: 60,
    });
    const clean = grainLot({ id: 'L-CLEAN', moisturePct: 14 });
    expect(effectiveGradeForLot(suspect)).toBe('sample');
    expect(effectiveGradeForLot(clean)).toBe('US No. 1');
    const state = withLot(withLot(base(), suspect), clean);
    expect(spotQuoteForLot(state, 'L-SUSPECT').grade).toBe('sample');
    const suspectSale = sellSpotLot(state, 'L-SUSPECT', 'corn', 1_000, 500);
    const cleanSale = sellSpotLot(state, 'L-CLEAN', 'corn', 1_000, 500);
    expect(suspectSale.grossRevenueCents).toBeLessThan(
      cleanSale.grossRevenueCents,
    );
  });

  test('negative: a dry lot is not silently downgraded to sample', () => {
    const clean = grainLot({ id: 'L-CLEAN', moisturePct: 14 });
    const sale = sellSpotLot(
      withLot(base(), clean),
      'L-CLEAN',
      'corn',
      1_000,
      500,
    );
    expect(sale.grossRevenueCents).toBeGreaterThan(0);
    expect(effectiveGradeForLot(clean)).not.toBe('sample');
  });
});

describe('GB-06 canonical structure resale and engine transport', () => {
  test('positive: sale gross matches the canonical structure basis', () => {
    const state = base();
    const structure = state.structures.find((item) => item.id === 'barn');
    expect(structure).toBeDefined();
    const result = invoke('sell_structure', state, { structureId: 'barn' });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['grossCents']).toBe(
      structureResaleValueAtCondition(
        structure as NonNullable<typeof structure>,
      ),
    );
    expect(data['transportCents']).toBe(AUCTION_TRANSPORT_CENTS);
  });

  test('negative: caller transport cannot reduce proceeds', () => {
    const state = base();
    const plain = invoke('sell_structure', state, { structureId: 'barn' });
    const tampered = invoke('sell_structure', state, {
      structureId: 'barn',
      transportCents: 1_000_000,
    });
    expect(tampered.code).toBe('OK');
    expect(dataOf(tampered)['proceedsCents']).toBe(
      dataOf(plain)['proceedsCents'],
    );
    expect(dataOf(tampered)['ignoredArgs']).toContain('transportCents');
  });
});

describe('GB-10 structure repair stays bounded and clears linked failure', () => {
  test('positive: a full repair clears the linked failed asset once', () => {
    const state = withFailedAsset(
      withStructure(base(), 'grain_bin_hopper', {
        infrastructureAssetId: 'hopper-asset',
      }),
      'hopper-asset',
      'grain_bin',
    );
    const structure = state.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(structure).toBeDefined();
    const cleared = clearLinkedStorageFailure(
      state,
      structure as NonNullable<typeof structure>,
      state.clock,
    );
    const asset = cleared.extendedSystems?.infrastructure?.assets.find(
      (item) => item.id === 'hopper-asset',
    );
    expect(asset?.failed).toBe(false);
    expect(failedStorageSpoilageFactor(cleared, 'grain_bin_hopper')).toBe(1);
    expect(
      clearLinkedStorageFailure(
        cleared,
        structure as NonNullable<typeof structure>,
        state.clock,
      ),
    ).toBe(cleared);
  });

  test('negative: an unlinked failure cannot be cleared by structure repair', () => {
    const state = withFailedAsset(base(), 'orphan-silo', 'silo');
    const structure = state.structures.find((item) => item.id === 'barn');
    expect(structure).toBeDefined();
    expect(
      clearLinkedStorageFailure(
        state,
        structure as NonNullable<typeof structure>,
        state.clock,
      ),
    ).toBe(state);
  });
});

describe('GB-11 storage observation publishes prep and risk', () => {
  test('positive: prep freshness and lot risk are observable', () => {
    const state = withLot(
      withStructure(base(), 'grain_bin_hopper', {
        lastBinPrepYearIndex: base().clock.yearIndex,
        lastBinPrepDay: base().clock.day,
        binBaited: true,
      }),
      grainLot({
        id: 'L-OBS',
        storageStructureId: 'grain_bin_hopper',
        moisturePct: 22,
        wetHoldingHours: 60,
        wetHoldingLimitHours: 48,
        grainTemperatureC: 25,
      }),
    );
    const storage = buildObservation(state).storage;
    const structure = storage?.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(structure?.prepFreshDaysRemaining).toBe(
      binPrepFreshDaysRemaining(
        state.structures.find((item) => item.id === 'grain_bin_hopper'),
        state.clock,
      ),
    );
    expect(structure?.riskSummary?.heating).toBe(true);
    const lot = storage?.lots.find((item) => item.lotId === 'L-OBS');
    expect(lot?.sampleGradeSuspected).toBe(true);
    expect(lot?.siloHeatingRisk).toBe(true);
  });

  test('negative: a stale prep never reads as fresh', () => {
    const state = withStructure(base(), 'grain_bin_hopper', {
      lastBinPrepYearIndex: 0,
      lastBinPrepDay: 1,
    });
    expect(
      binPrepFreshDaysRemaining(
        { lastBinPrepYearIndex: 0, lastBinPrepDay: 1 },
        { yearIndex: 1, day: 200 },
      ),
    ).toBe(0);
    const storage = buildObservation(state).storage;
    expect(
      storage?.structures.find((item) => item.id === 'grain_bin_hopper')
        ?.prepFreshDaysRemaining,
    ).toBeGreaterThanOrEqual(0);
  });
});

/** Persisted harness lot + standby worker required for a safe bin entry. */
function withBinEntryPrereqs(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      grainLot({
        id: 'L-SAFE',
        quantity: 100,
        storageStructureId: 'grain_bin_hopper',
      }),
      grainLot({
        id: 'L-OXY',
        quantity: 100,
        storageStructureId: 'grain_bin_hopper',
      }),
      {
        id: 'L-HARNESS',
        productId: 'safety_harness',
        quantity: 1,
        unit: 'each',
        valueCents: 10_000,
      },
    ],
    labour: {
      wagesPayableCents: 0,
      workers: [
        {
          id: 'W-OBSERVER',
          role: 'standby observer',
          skill: 0.6,
          hourlyWageCents: 1_000,
          shiftHours: 8,
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
        },
      ],
    },
    extendedSystems: {
      ...state.extendedSystems,
      binEntrySafety: { standbyObserverId: 'W-OBSERVER' },
    },
  };
}

describe('GB-07 bin-entry safety is state-derived, not caller-attested', () => {
  test('positive: persisted harness and observer open the bin; caller oxygen is ignored', () => {
    const state = withBinEntryPrereqs(base());
    const result = invoke('manage_storage', state, {
      action: 'enter_bin',
      lotId: 'L-SAFE',
      oxygenPct: 21,
      crustedGrain: false,
      harnessUsed: true,
      standbyObserver: true,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['allowed']).toBe(true);
    expect(dataOf(result)['ignoredArgs']).toEqual(
      expect.arrayContaining(['oxygenPct', 'harnessUsed', 'standbyObserver']),
    );
  });

  test('negative: forged harness/observer cannot open a bin without persisted evidence', () => {
    const state = withLot(base(), grainLot({ id: 'L-FORCED', quantity: 100 }));
    const before = state.inventory.find((lot) => lot.id === 'L-HARNESS');
    const result = invoke('manage_storage', state, {
      action: 'enter_bin',
      lotId: 'L-FORCED',
      oxygenPct: 21,
      crustedGrain: false,
      harnessUsed: true,
      standbyObserver: true,
    });
    expect(result.code).toBe('ENTRY_DENIED');
    const reasons = dataOf(result)['reasons'] as readonly string[];
    expect(reasons).toContain('safety harness required');
    expect(reasons).toContain('standby observer required');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(before).toBeUndefined();
  });

  test('negative: a forged low oxygen reading cannot override the engine default', () => {
    const state = withBinEntryPrereqs(base());
    const result = invoke('manage_storage', state, {
      action: 'enter_bin',
      lotId: 'L-OXY',
      oxygenPct: 5,
      crustedGrain: false,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toContain('oxygenPct');
    expect(dataOf(result)['reasons']).not.toContain('oxygen below 19.5%');
  });
});

describe('GB-08 storage fill/draw capacity blocks are explicit and actionable', () => {
  test('positive: the storage work-order vocabulary is registered', () => {
    expect(WORK_ORDER_OPERATIONS).toContain('store_grain');
    expect(WORK_ORDER_OPERATIONS).toContain('draw_grain');
  });

  test('negative: an over-capacity store is rejected with an enabling tool, not queued', () => {
    const state = withLot(
      withStructure(base(), 'grain_bin_hopper', { capacity: 100 }),
      grainLot({ id: 'L-OVERFILL', quantity: 1_000 }),
    );
    const result = invoke('store_grain', state, {
      lotId: 'L-OVERFILL',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('UNSAFE_STORAGE');
    const data = dataOf(result);
    expect(data['operation']).toBe('store_grain');
    expect(data['enablingTool']).toBe('build_structure');
    expect(data['queued']).toBe(false);
    expect(result.state).toBe(state);
  });

  test('negative: start_work_order refuses the non-executable fill/draw vocabulary with an actionable tool', () => {
    const result = invoke('start_work_order', base(), {
      operation: 'store_grain',
      fieldId: 'F-001',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['enablingTool']).toBe('manage_storage');
  });
});

describe('GB-12 storage mutations support dry-run previews', () => {
  test('positive: manage_storage dry_run returns a preview with no state change', () => {
    expect(toolAcceptsDryRun('manage_storage')).toBe(true);
    const state = base();
    const result = invoke('manage_storage', state, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
      dry_run: true,
    });
    expect(result.state).toBe(state);
    const preview = dataOf(result) as {
      dryRun?: boolean;
      previewDigest?: string;
      stateChanged?: boolean;
      previewChanges?: readonly string[];
    };
    expect(preview.dryRun).toBe(true);
    expect(typeof preview.previewDigest).toBe('string');
    expect(
      state.structures.find((item) => item.id === 'grain_bin_hopper')
        ?.binBaited,
    ).toBeUndefined();
  });

  test('negative: a live prep still mutates state when dry_run is absent', () => {
    const state = base();
    const result = invoke('manage_storage', state, {
      action: 'prep_bin',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('OK');
    expect(result.state).not.toBe(state);
    expect(
      result.state.structures.find((item) => item.id === 'grain_bin_hopper')
        ?.binBaited,
    ).toBe(true);
  });
});

describe('F-12-04 opening hopper links to the opening grain_bin asset', () => {
  test('positive: the opening hopper resolves the healthy grain_bin asset', () => {
    const state = base();
    const hopper = state.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(hopper?.infrastructureAssetId).toBe('grain_bin');
    expect(failedStorageSpoilageFactor(state, 'grain_bin_hopper')).toBe(1);
  });

  test('negative: a failed opening grain_bin raises the hopper factor and blocks store_grain', () => {
    const opening = base();
    const failed = withLot(
      {
        ...opening,
        extendedSystems: {
          ...opening.extendedSystems,
          infrastructure: {
            ...opening.extendedSystems?.infrastructure,
            assets: (opening.extendedSystems?.infrastructure?.assets ?? []).map(
              (asset) =>
                asset.id === 'grain_bin' ? { ...asset, failed: true } : asset,
            ),
          },
        },
      },
      grainLot({ id: 'L-LINKED-BIN' }),
    );
    expect(
      failedStorageSpoilageFactor(failed, 'grain_bin_hopper'),
    ).toBeGreaterThan(1);
    const result = invoke('store_grain', failed, {
      lotId: 'L-LINKED-BIN',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('STRUCTURE_FAILED');
    expect(dataOf(result)['enablingTool']).toBe('repair_infrastructure_asset');
  });
});

describe('F-01 the silo is a first-class bushel storage structure', () => {
  test('positive: store_grain accepts a lot into the opening silo and the view reports it', () => {
    const state = withLot(
      base(),
      grainLot({ id: 'L-SILO', quantity: 500, moisturePct: 14 }),
    );
    const stored = invoke('store_grain', state, {
      lotId: 'L-SILO',
      structureId: 'silo',
    });
    expect(stored.code).toBe('OK');
    expect(
      stored.state.inventory.find((lot) => lot.id === 'L-SILO')
        ?.storageStructureId,
    ).toBe('silo');
    const view = buildObservation(stored.state).storage?.structures.find(
      (item) => item.id === 'silo',
    );
    expect(view?.capacityUnit).toBe('bu');
    expect(view?.capacity).toBe(2_000);
    expect(view?.used).toBe(500);
    expect(view?.free).toBe(1_500);
  });

  test('negative: a full silo refuses a second lot and leaves state unchanged', () => {
    const state = withLot(
      withStructure(base(), 'silo', { capacity: 100 }),
      grainLot({ id: 'L-FILL', quantity: 1_000 }),
    );
    const result = invoke('store_grain', state, {
      lotId: 'L-FILL',
      structureId: 'silo',
    });
    expect(result.code).toBe('UNSAFE_STORAGE');
    expect(result.state).toBe(state);
    expect(dataOf(result)['capacityShortfallBu']).toBe(900);
  });

  test('positive: build_structure can add another silo on the next free id', () => {
    const built = invoke('build_structure', base(), {
      structureKind: 'silo',
      capacityBu: 1_000,
    });
    expect(built.code).toBe('OK');
    expect(dataOf(built)['structureId']).toBe('silo_2');
    const extra = built.state.structures.find((item) => item.id === 'silo_2');
    expect(extra?.capacityUnit).toBe('bu');
    expect(extra?.infrastructureAssetId).toBe('silo-2');
    expect(
      built.state.extendedSystems?.infrastructure?.assets.some(
        (asset) => asset.id === 'silo-2' && asset.kind === 'silo',
      ),
    ).toBe(true);
  });
});

describe('F-02 a failed silo asset prices the grain stored in it', () => {
  function withFailedSilo(state: FarmState): FarmState {
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'silo' ? { ...asset, failed: true } : asset,
          ),
        },
      },
    };
  }

  test('positive: a failed silo asset raises the spoilage factor and refuses store_grain', () => {
    const failed = withLot(
      withFailedSilo(base()),
      grainLot({ id: 'L-SILO-FAIL', quantity: 100, moisturePct: 14 }),
    );
    expect(failedStorageSpoilageFactor(failed, 'silo')).toBeGreaterThan(1);
    const result = invoke('store_grain', failed, {
      lotId: 'L-SILO-FAIL',
      structureId: 'silo',
    });
    expect(result.code).toBe('STRUCTURE_FAILED');
    expect(dataOf(result)['enablingTool']).toBe('repair_infrastructure_asset');
  });

  test('negative: a healthy silo prices the healthy 1.0 factor', () => {
    expect(failedStorageSpoilageFactor(base(), 'silo')).toBe(1);
  });
});

describe('F-04 opening structures repair without a prior construct order', () => {
  test('positive: a decayed opening bin repairs in place and clears storm damage only at full condition', () => {
    const damaged = withStructure(base(), 'grain_bin_hopper', {
      condition: 50,
      stormDamagePct: 20,
      resaleValueCents: 571_429,
    });
    const cashBefore = damaged.finance.cashCents;
    const first = invoke('repair_structure', damaged, {
      structureId: 'grain_bin_hopper',
      conditionGain: 20,
    });
    expect(first.code).toBe('OK');
    const after = first.state.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(after?.condition).toBe(70);
    expect(after?.stormDamagePct ?? 0).toBeGreaterThan(0);
    expect(first.state.finance.cashCents).toBeLessThan(cashBefore);

    const toFull = invoke('repair_structure', first.state, {
      structureId: 'grain_bin_hopper',
      conditionGain: 25,
    });
    expect(toFull.code).toBe('OK');
    const full = toFull.state.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(full?.condition).toBe(95);
    const finalStep = invoke('repair_structure', toFull.state, {
      structureId: 'grain_bin_hopper',
      conditionGain: 25,
    });
    expect(finalStep.code).toBe('OK');
    const repaired = finalStep.state.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(repaired?.condition).toBe(100);
    expect(repaired?.stormDamagePct ?? 0).toBe(0);
  });

  test('negative: repair at full condition returns STRUCTURE_AT_FULL_CONDITION with no write', () => {
    const full = withStructure(base(), 'grain_bin_hopper', { condition: 100 });
    const result = invoke('repair_structure', full, {
      structureId: 'grain_bin_hopper',
      conditionGain: 20,
    });
    expect(result.code).toBe('STRUCTURE_AT_FULL_CONDITION');
    expect(result.state).toBe(full);
  });
});

describe('F-06 the observation publishes the net cash realisation', () => {
  test('positive: the hopper-bin sale row carries the 3% + 15,000c settlement', () => {
    const row = buildObservation(base()).sales?.assetSales?.structures.find(
      (item) => item.id === 'grain_bin_hopper',
    );
    expect(row?.saleGrossCents).toBe(800_000);
    expect(row?.commissionCents).toBe(24_000);
    expect(row?.transportCents).toBe(AUCTION_TRANSPORT_CENTS);
    expect(row?.estimatedProceedsCents).toBe(761_000);
    expect(row?.enablingTool).toBe('sell_structure');
  });

  test('negative: the machinery auction ring does not price a structure id', () => {
    const result = invoke('list_machine_auction', base(), {
      machineId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('UNKNOWN_MACHINE');
  });
});
