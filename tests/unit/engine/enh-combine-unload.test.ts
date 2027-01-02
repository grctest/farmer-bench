/** Regressions for partial combine unloads: exact transfer and conserved bushels. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { splitGrainLotForUnload } from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { storedQuantityInStructure } from '../../../src/farmbench/engine/storage-logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-combine-unload]]
const catalog = await loadCatalogBundle();

const BIN_ID = 'grain_bin_hopper';
const LOT_ID = 'L-WO-UNLOAD-1';

/** Options for the unload fixture. */
interface UnloadFixture {
  readonly tankBu?: number;
  readonly capacityBu?: number;
  readonly lotBu?: number;
  readonly binCapacityBu?: number;
}

/**
 * A starting state with one combine carrying an onboard harvest lot.
 * The lot id follows the `L-<work order>` convention the unload path reads.
 */
function fixture(options: UnloadFixture = {}): {
  machineId: string;
  state: FarmState;
} {
  const state = buildStartingState(catalog);
  const combine = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'combine_class7',
  );
  if (combine === undefined) throw new Error('missing opening combine');
  const lotBu = options.lotBu ?? 300;
  const order: WorkOrderState = {
    id: 'WO-UNLOAD-1',
    operation: 'harvest',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: 10,
    machineId: combine.machineId,
    operatorId: 'W-owner',
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 7,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId: 'corn' },
  };
  return {
    machineId: combine.machineId,
    state: {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === combine.machineId
            ? {
                ...machine,
                grainTankCapacityBu: options.capacityBu ?? 350,
                grainTankBu: options.tankBu ?? 300,
              }
            : machine,
        ),
      },
      workOrders: [...state.workOrders, order],
      inventory: [
        ...state.inventory,
        {
          id: LOT_ID,
          productId: 'corn',
          quantity: lotBu,
          unit: 'bu',
          valueCents: lotBu * 450,
          grade: 'No. 2',
          moisturePct: 14.5,
          testWeight: 56,
        },
      ],
      structures: state.structures.map((structure) =>
        structure.id === BIN_ID
          ? { ...structure, capacity: options.binCapacityBu ?? 100_000 }
          : structure,
      ),
    },
  };
}

/** Invokes the unload tool against a fixture state. */
function unload(
  state: ReturnType<typeof fixture>['state'],
  args: Record<string, unknown>,
) {
  const tool = findTool('unload_grain');
  if (tool === undefined) throw new Error('unload_grain missing');
  return tool.invoke(state, args, { catalog });
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Onboard bushels reported by the combine after an action. */
function tankOf(
  state: ReturnType<typeof fixture>['state'],
  machineId: string,
): number | undefined {
  return state.machinery.machines.find(
    (machine) => machine.machineId === machineId,
  )?.grainTankBu;
}

describe('partial unload_grain transfers exactly the tank bushels', () => {
  test('unloading 100 of 300 bu leaves 200 onboard and stores exactly 100', () => {
    const { state, machineId } = fixture();
    const binBefore = storedQuantityInStructure(state.inventory, BIN_ID);
    const result = unload(state, {
      machineId,
      structureId: BIN_ID,
      bushels: 100,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['bushels']).toBe(100);
    expect(tankOf(result.state, machineId)).toBe(200);
    expect(
      storedQuantityInStructure(result.state.inventory, BIN_ID) - binBefore,
    ).toBe(100);
    const stored = result.state.inventory.find((lot) => lot.id === LOT_ID);
    expect(stored?.storageStructureId).toBe(BIN_ID);
    expect(stored?.quantity).toBe(100);
    expect(stored?.grade).toBe('No. 2');
    expect(stored?.moisturePct).toBe(14.5);
    const remainder = result.state.inventory.find(
      (lot) => lot.grainTankRemainderOf === LOT_ID,
    );
    expect(remainder?.quantity).toBe(200);
    expect(remainder?.storageStructureId).toBeUndefined();
    expect(remainder?.grade).toBe('No. 2');
    expect(new Set(result.state.inventory.map((lot) => lot.id)).size).toBe(
      result.state.inventory.length,
    );
  });

  test('a partial unload fits a tight bin that could not hold the whole lot', () => {
    const probe = fixture();
    const occupied = storedQuantityInStructure(probe.state.inventory, BIN_ID);
    const { state, machineId } = fixture({ binCapacityBu: occupied + 150 });
    const result = unload(state, {
      machineId,
      structureId: BIN_ID,
      bushels: 100,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['bushels']).toBe(100);
    expect(tankOf(result.state, machineId)).toBe(200);
  });

  test('a second unload drains the remaining tank remainder', () => {
    const { state, machineId } = fixture();
    const first = unload(state, {
      machineId,
      structureId: BIN_ID,
      bushels: 100,
    });
    const second = unload(first.state, {
      machineId,
      structureId: BIN_ID,
      bushels: 200,
    });
    expect(second.code).toBe('OK');
    expect(dataOf(second)['bushels']).toBe(200);
    expect(tankOf(second.state, machineId)).toBe(0);
  });

  test('two partial unloads conserve the total bushels', () => {
    const { state, machineId } = fixture();
    const binBefore = storedQuantityInStructure(state.inventory, BIN_ID);
    const first = unload(state, {
      machineId,
      structureId: BIN_ID,
      bushels: 120,
    });
    const second = unload(first.state, {
      machineId,
      structureId: BIN_ID,
      bushels: 90,
    });
    const storedDelta =
      storedQuantityInStructure(second.state.inventory, BIN_ID) - binBefore;
    expect(storedDelta).toBe(210);
    expect((tankOf(second.state, machineId) ?? 0) + storedDelta).toBe(300);
  });
});

describe('partial unload_grain refuses or caps without minting', () => {
  test('a request above the tank is refused without mutation', () => {
    const { state, machineId } = fixture();
    const result = unload(state, {
      machineId,
      structureId: BIN_ID,
      bushels: 301,
    });
    expect(result.code).toBe('GRAIN_TANK_EMPTY');
    expect(result.state).toBe(state);
  });

  test('a request above the onboard lots is capped without a negative tank', () => {
    const { state, machineId } = fixture({ tankBu: 300, lotBu: 100 });
    const binBefore = storedQuantityInStructure(state.inventory, BIN_ID);
    const result = unload(state, {
      machineId,
      structureId: BIN_ID,
      bushels: 250,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['bushels']).toBe(100);
    // The counter tracks the grain actually onboard, so an empty onboard set
    // leaves the tank at zero rather than a phantom 200 bu.
    expect(tankOf(result.state, machineId)).toBe(0);
    expect(
      storedQuantityInStructure(result.state.inventory, BIN_ID) - binBefore,
    ).toBe(100);
  });

  test('a bin without room refuses the unload without mutation', () => {
    const { state, machineId } = fixture({ binCapacityBu: 50 });
    const result = unload(state, {
      machineId,
      structureId: BIN_ID,
      bushels: 100,
    });
    expect(result.code).toBe('TANK_CAPACITY');
    expect(result.state).toBe(state);
  });
});

describe('splitGrainLotForUnload preserves value and quality', () => {
  test('a partial split keeps quality on both shares and conserves value', () => {
    const lot: InventoryLotState = {
      id: 'L-SPLIT',
      productId: 'corn',
      quantity: 300,
      unit: 'bu',
      valueCents: 135_000,
      grade: 'No. 1',
      moisturePct: 13.5,
      storageQuality: { cropId: 'corn', handlingClass: 'grain' },
    };
    const split = splitGrainLotForUnload(lot, 100, [lot]);
    expect(split.moved.id).toBe('L-SPLIT');
    expect(split.moved.quantity).toBe(100);
    expect(split.remainder?.id).not.toBe('L-SPLIT');
    expect(split.remainder?.quantity).toBe(200);
    expect(split.remainder?.grainTankRemainderOf).toBe('L-SPLIT');
    expect(split.moved.valueCents + (split.remainder?.valueCents ?? 0)).toBe(
      135_000,
    );
    expect(split.moved.grade).toBe('No. 1');
    expect(split.remainder?.moisturePct).toBe(13.5);
    expect(split.remainder?.storageQuality?.handlingClass).toBe('grain');
  });

  test('a whole-lot move leaves no remainder', () => {
    const lot: InventoryLotState = {
      id: 'L-WHOLE',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 45_000,
    };
    const split = splitGrainLotForUnload(lot, 100, [lot]);
    expect(split.remainder).toBeNull();
    expect(split.moved).toBe(lot);
  });
});
