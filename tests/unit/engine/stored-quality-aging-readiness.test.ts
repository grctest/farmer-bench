/** Stored-quality aging readout, unloading clock, drying reconditioning and bin capacity regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { performBinEntry } from '../../../src/farmbench/engine/bin-entry.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  cropQualitySaleOverlay,
  grainGradeAfterReconditioning,
  grainGradeAfterStorageDays,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { ageStoredGrainGradesNight } from '../../../src/farmbench/engine/market-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const BIN_ID = 'grain_bin_hopper';

function clockForDay(day: number): FarmState['clock'] {
  return clockAtTick((day - 1) * 4 + 3);
}

function withClockAndLot(
  day: number,
  lot: InventoryLotState,
  extra?: Partial<FarmState>,
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    ...(extra ?? {}),
    clock: clockForDay(day),
    inventory: [...base.inventory, lot],
  };
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} missing`);
  return entry;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  return tool(name).invoke(state, args, { catalog });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function cornLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-AGE-TEST',
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    moisturePct: 15,
    storageStructureId: BIN_ID,
    ...overrides,
  };
}

describe('F1 unload_grain and enter_bin stamp the storage-quality clock', () => {
  test('unload_grain writes storageQuality so the Night writer ages the lot', () => {
    const base = buildStartingState(catalog);
    const combine = base.machinery.machines.find(
      (machine) => machine.equipmentId === 'combine_class7',
    );
    if (combine === undefined) throw new Error('missing opening combine');
    const order: WorkOrderState = {
      id: 'WO-UNLOAD-AGING',
      operation: 'harvest',
      fieldId: base.fields[0]?.id ?? 'F-001',
      acres: 10,
      machineId: combine.machineId,
      operatorId: 'W-owner',
      priority: 0,
      createdTick: base.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 7,
      startedTick: base.clock.ticks,
      lastProgressTick: base.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    };
    const lotId = `L-${order.id}`;
    const state: FarmState = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === combine.machineId
            ? {
                ...machine,
                grainTankCapacityBu: 350,
                grainTankBu: 300,
              }
            : machine,
        ),
      },
      workOrders: [...base.workOrders, order],
      inventory: [
        ...base.inventory,
        {
          id: lotId,
          productId: 'corn',
          quantity: 300,
          unit: 'bu',
          valueCents: 300 * 460,
          grade: 'US No. 1',
          moisturePct: 15,
        },
      ],
      structures: base.structures.map((structure) =>
        structure.id === BIN_ID
          ? { ...structure, capacity: 100_000 }
          : structure,
      ),
    };
    const result = invoke('unload_grain', state, {
      machineId: combine.machineId,
      structureId: BIN_ID,
      bushels: 300,
    });
    expect(result.code).toBe('OK');
    const moved = result.state.inventory.find(
      (entry) => entry.storageStructureId === BIN_ID && entry.quantity === 300,
    );
    expect(moved).toBeDefined();
    expect(moved?.storageQuality?.storedDay).toBe(state.clock.day);
    expect(moved?.storageQuality?.handlingClass).toBe('grain');
    expect(moved?.storageQuality?.gradeAtStorageEntry).toBe('US No. 1');

    const aged = ageStoredGrainGradesNight(
      result.state.inventory,
      clockForDay(44),
    );
    const agedLot = aged.find((entry) => entry.id === moved?.id);
    expect(agedLot?.grade).toBe('US No. 2');
  });

  test('performBinEntry completes a missing clock on a binned lot', () => {
    const state = withClockAndLot(
      1,
      cornLot({ id: 'L-BINNED', storageQuality: undefined }),
    );
    const result = performBinEntry(
      state,
      { lotId: 'L-BINNED' },
      { airTemperatureC: 20, relativeHumidityPct: 60 },
      state.clock,
      {
        oxygenPct: 21,
        crustedGrain: false,
        harnessUsed: true,
        standbyObserver: true,
        ignoredArgs: [],
        sources: { oxygen: 'probe', harness: 'inventory', observer: 'labour' },
      },
    );
    expect(result.code).toBe('OK');
    const stamped = result.state.inventory.find(
      (entry) => entry.id === 'L-BINNED',
    );
    expect(stamped?.storageQuality?.storedDay).toBe(state.clock.day);
    expect(stamped?.storageQuality?.gradeAtStorageEntry).toBe('US No. 1');
  });
});

describe('F2 grain storage-aging readouts are published', () => {
  const agedLot = cornLot({
    id: 'L-AGING-READ',
    grade: 'US No. 2',
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0.05,
      gradeAtStorageEntry: 'US No. 1',
    },
  });

  test('observation storage row, get_storage_status and sale overlay publish days/loss/projection', () => {
    const state = withClockAndLot(60, agedLot);
    const obs = buildObservation(state, { catalog });
    const storageRow = obs.storage?.lots?.find(
      (row) => row.lotId === 'L-AGING-READ',
    );
    expect(storageRow?.storageLossPct).toBe(0.05);
    expect(storageRow?.daysStored).toBe(59);
    expect(storageRow?.storageSensitive).toBe(true);
    expect(storageRow?.projectedGrade30d).toBe('US No. 3');

    const status = invoke('get_storage_status', state, {
      lotId: 'L-AGING-READ',
    });
    expect(status.code).toBe('OK');
    const grainRow = (
      dataOf(status)['lots'] as readonly Record<string, unknown>[]
    ).find((row) => row['lotId'] === 'L-AGING-READ');
    expect(grainRow?.['grade']).toBe('US No. 2');
    expect(grainRow?.['daysStored']).toBe(59);
    expect(grainRow?.['storageLossPct']).toBe(0.05);
    expect(grainRow?.['storageSensitive']).toBe(true);
    expect(grainRow?.['projectedGrade30d']).toBe('US No. 3');

    const overlay = cropQualitySaleOverlay(
      state,
      'L-AGING-READ',
      'spot_elevator',
    );
    expect(overlay.daysStored).toBe(59);
    expect(overlay.storageLossPct).toBe(0.05);
    expect(overlay.projectedGrade30d).toBe('US No. 3');
  });

  test('get_quality_schedule publishes the storage-days ladder', () => {
    const state = buildStartingState(catalog);
    const schedule = invoke('get_quality_schedule', state, {
      cropId: 'corn_early',
    });
    expect(schedule.code).toBe('OK');
    const ladder = dataOf(schedule)['storageDaysLadder'] as {
      storageSensitive: boolean;
      effectiveDaysPerStoredDay: number;
      checkpoints: readonly Record<string, unknown>[];
    };
    expect(ladder.storageSensitive).toBe(true);
    expect(ladder.effectiveDaysPerStoredDay).toBe(1.5);
    const day120 = ladder.checkpoints.find(
      (row) => row['daysInStorage'] === 120,
    );
    expect(day120?.['US No. 1']).toBe('US No. 3');
  });
});

describe('F3 sales slice keeps the harvested grain lot', () => {
  test('harvested corn lot surfaces ahead of inert consumables', () => {
    const lot = cornLot({
      id: 'L-HARVESTED-CORN',
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
        gradeAtStorageEntry: 'US No. 1',
      },
    });
    const state = withClockAndLot(60, lot);
    const sales = buildSalesObservationSlices(state);
    const ids = (sales?.saleableLots ?? []).map((entry) => entry.lotId);
    expect(ids).toContain('L-HARVESTED-CORN');
    const row = sales?.saleableLots?.find(
      (entry) => entry.lotId === 'L-HARVESTED-CORN',
    );
    expect(row?.cropQualityOutlook?.daysStored).toBe(59);
    expect(row?.cropQualityOutlook?.projectedGrade30d).toBe('US No. 3');
  });
});

describe('F4 drying recovers at most one age-lost ladder step', () => {
  test('pure reconditioning ladder is bounded by the bin-entry grade', () => {
    expect(grainGradeAfterReconditioning('US No. 3', 12, 15, 'US No. 1')).toBe(
      'US No. 2',
    );
    expect(grainGradeAfterReconditioning('sample', 12, 15, 'US No. 1')).toBe(
      'US No. 3',
    );
    expect(grainGradeAfterReconditioning('US No. 1', 12, 15, 'US No. 2')).toBe(
      'US No. 1',
    );
    expect(grainGradeAfterReconditioning('US No. 3', 12, 15, undefined)).toBe(
      'US No. 3',
    );
    expect(
      grainGradeAfterReconditioning('high moisture', 13, 15, 'US No. 1'),
    ).toBe('US No. 1');
  });

  test('dry_batch recovers one aged step and clears the storage-loss dock', () => {
    const lot = cornLot({
      id: 'L-AGED-DRY',
      grade: 'US No. 3',
      moisturePct: 17,
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0.08,
        gradeAtStorageEntry: 'US No. 1',
      },
    });
    const state = withClockAndLot(84, lot, {
      finance: { ...buildStartingState(catalog).finance, cashCents: 5_000_000 },
    });
    const result = invoke('manage_storage', state, {
      action: 'dry_batch',
      lotId: 'L-AGED-DRY',
      targetMoisturePct: 14,
    });
    expect(result.code).toBe('OK');
    const dried = result.state.inventory.find(
      (entry) => entry.id === 'L-AGED-DRY',
    );
    expect(dried?.grade).toBe('US No. 2');
    expect(dried?.storageQuality?.storageLossPct).toBe(0);
    expect(dried?.storageQuality?.storedDay).toBe(state.clock.day);
  });

  test('dry_batch does not upgrade a lot that never recorded an entry grade', () => {
    const lot = cornLot({
      id: 'L-PLAIN-DRY',
      grade: 'US No. 3',
      moisturePct: 17,
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0.08,
      },
    });
    const state = withClockAndLot(84, lot, {
      finance: { ...buildStartingState(catalog).finance, cashCents: 5_000_000 },
    });
    const result = invoke('manage_storage', state, {
      action: 'dry_batch',
      lotId: 'L-PLAIN-DRY',
      targetMoisturePct: 14,
    });
    expect(result.code).toBe('OK');
    const dried = result.state.inventory.find(
      (entry) => entry.id === 'L-PLAIN-DRY',
    );
    expect(dried?.grade).toBe('US No. 3');
  });
});

describe('F5 a second grain bin can be built and fills a large harvest', () => {
  test('build_structure allocates a unique bin id and store_grain accepts a large lot', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
    };
    const built = invoke('build_structure', state, {
      structureKind: 'grain_bin_hopper',
      capacityBu: 5_000,
    });
    expect(built.code).toBe('OK');
    const binId = dataOf(built)['structureId'] as string;
    expect(binId).toBe('grain_bin_hopper_2');
    const bin = built.state.structures.find(
      (structure) => structure.id === binId,
    );
    expect(bin?.capacity).toBe(5_000);

    const lot = cornLot({
      id: 'L-BIG-HARVEST',
      quantity: 4_500,
      valueCents: 4_500 * 460,
      storageStructureId: undefined,
    });
    const withLot: FarmState = {
      ...built.state,
      inventory: [...built.state.inventory, lot],
    };
    const stored = invoke('store_grain', withLot, {
      lotId: 'L-BIG-HARVEST',
      structureId: binId,
    });
    expect(stored.code).toBe('OK');
    const placed = stored.state.inventory.find(
      (entry) => entry.id === 'L-BIG-HARVEST',
    );
    expect(placed?.storageStructureId).toBe(binId);
    expect(placed?.storageQuality?.storedDay).toBe(withLot.clock.day);
  });
});

describe('F7 high moisture stays off the storage-days ladder', () => {
  test('wet lots are priced by the moisture/drying gate, not the day ladder', () => {
    expect(grainGradeAfterStorageDays('high moisture', 300, true)).toBe(
      'high moisture',
    );
  });
});
