/** Combine (used class 7) readiness regressions for CC7-001, CC7-004, CC7-007 and CC7-010. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { dayOrdinal } from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { postWorkOrderCosts } from '../../../src/farmbench/engine/scheduler/index.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-combine-class7]]
const catalog = await loadCatalogBundle();
const SEED = 'combine-class7-readiness';

function cornStand(): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    biologicalYieldPerAcre: 150,
  };
}

function matureState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return { ...base, fields: [{ ...field, cropStand: cornStand() }] };
}

function withCalibration(state: FarmState, ordinal: number): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === 'combine_class7'
          ? { ...machine, calibrationDays: { combine: ordinal } }
          : machine,
      ),
    },
  };
}

interface CombineSettings {
  readonly cylinderConcaveMm?: number;
  readonly fanRpm?: number;
  readonly groundSpeedKph?: number;
}

function harvestOrder(
  state: FarmState,
  settings: CombineSettings,
): WorkOrderState {
  return {
    id: 'WO-CC7-HARVEST',
    operation: 'harvest',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: state.fields[0]?.acres ?? 40,
    machineId: 'combine_class7',
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId: 'corn', ...settings },
  };
}

function settle(state: FarmState, settings: CombineSettings): FarmState {
  return applyCropWorkOrderCompletion(
    state,
    harvestOrder(state, settings),
    catalog.crops,
    { ...state.clock, phase: 'afternoon' },
    catalog.grainHandling,
    SEED,
  );
}

function lotOf(state: FarmState) {
  const lot = state.inventory.find((item) => item.id === 'L-WO-CC7-HARVEST');
  if (lot === undefined) throw new Error('missing graded harvest lot');
  return lot;
}

describe('CC7-001: live combine settlement is the single authority', () => {
  test('in-window calibrated pass keeps full graded bushels and emits no loss notice', () => {
    const base = matureState();
    const calibrated = withCalibration(
      base,
      dayOrdinal(base.clock.yearIndex, base.clock.day),
    );
    const done = settle(calibrated, {
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 6,
    });
    expect(lotOf(done).harvestReport?.rotorLossPct ?? 0).toBe(0);
    expect(
      done.notices.some((notice) => notice.code === 'COMBINE_SETTINGS_LOSS'),
    ).toBe(false);
  });

  test('stale calibration debits the base rotor loss and emits one notice', () => {
    const base = matureState();
    const secondYear = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 1 },
    };
    const calibrated = withCalibration(secondYear, dayOrdinal(1, 1));
    const stale = withCalibration(secondYear, 0);
    const settings: CombineSettings = {
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 6,
    };
    const freshDone = settle(calibrated, settings);
    const staleDone = settle(stale, settings);
    expect(lotOf(staleDone).quantity).toBeLessThan(lotOf(freshDone).quantity);
    expect(lotOf(staleDone).harvestReport?.rotorLossPct).toBe(2);
    const notices = staleDone.notices.filter(
      (notice) => notice.code === 'COMBINE_SETTINGS_LOSS',
    );
    expect(notices).toHaveLength(1);
  });

  test('a 12 kph pass loses bushels even when calibration is current', () => {
    const base = matureState();
    const calibrated = withCalibration(
      base,
      dayOrdinal(base.clock.yearIndex, base.clock.day),
    );
    const slow = settle(calibrated, {
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 6,
    });
    const fast = settle(calibrated, {
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 12,
    });
    expect(lotOf(fast).quantity).toBeLessThan(lotOf(slow).quantity);
    expect(
      fast.notices.some((notice) => notice.code === 'COMBINE_SETTINGS_LOSS'),
    ).toBe(true);
  });
});

describe('CC7-007: cracked-grain dockage is charged once', () => {
  test('a tight concave lowers cents per bushel by the published dockage', () => {
    const started = matureState();
    const base = withCalibration(
      started,
      dayOrdinal(started.clock.yearIndex, started.clock.day),
    );
    const clean = settle(base, { cylinderConcaveMm: 12, fanRpm: 900 });
    const cracked = settle(base, { cylinderConcaveMm: 1, fanRpm: 900 });
    const cleanLot = lotOf(clean);
    const crackedLot = lotOf(cracked);
    // A tight concave cracks grain: the dockage is charged once per bushel,
    // so the per-bushel rate falls by the published amount. Quantity differs
    // only through the separate rotor-loss channel (the out-of-window concave
    // forfeits one tuning credit), never through the dockage itself.
    expect(crackedLot.valueCents).toBeLessThan(cleanLot.valueCents);
    expect(crackedLot.harvestReport?.crackedGrainPct ?? 0).toBeCloseTo(0.08, 4);
    expect(crackedLot.harvestReport?.dockageCentsPerBu ?? 0).toBeGreaterThan(0);
    expect(cleanLot.harvestReport?.dockageCentsPerBu ?? 0).toBe(0);
    const grainPrice = catalog.crops.crops.find(
      (crop) => crop.id === 'corn',
    )?.base_price;
    if (grainPrice === null || grainPrice === undefined) {
      throw new Error('corn has no catalog price');
    }
    const expectedDockage = Math.round(grainPrice.amount_cents * 0.08 * 0.5);
    const cleanRate = cleanLot.valueCents / cleanLot.quantity;
    const crackedRate = crackedLot.valueCents / crackedLot.quantity;
    expect(Math.abs(cleanRate - crackedRate - expectedDockage)).toBeLessThan(2);
  });
});

describe('CC7-004: on-board fuel burn is not charged to cash twice', () => {
  test('an on-board-tank machine posts wear only; fuel was expensed at refuel', () => {
    const state = matureState();
    const order = harvestOrder(state, {});
    const after = postWorkOrderCosts(state, order, 20, 0.5);
    const posting = after.ledger.postings.at(-1);
    expect(posting?.entries).toBeDefined();
    expect(
      posting?.entries.some(
        (entry) => entry.accountId === 'fuel' && entry.direction === 'debit',
      ),
    ).toBe(false);
    expect(
      posting?.entries.some(
        (entry) =>
          entry.accountId === 'inventory' && entry.direction === 'credit',
      ),
    ).toBe(false);
    expect(
      posting?.entries.some(
        (entry) => entry.accountId === 'repairs' && entry.direction === 'debit',
      ),
    ).toBe(true);
    expect(
      posting?.entries.some(
        (entry) => entry.accountId === 'cash' && entry.direction === 'credit',
      ),
    ).toBe(true);
  });

  test('a zero-burn, zero-wear pass on an on-board-tank machine posts nothing', () => {
    const state = matureState();
    const order = harvestOrder(state, {});
    expect(postWorkOrderCosts(state, order, 20, 0)).toBe(state);
  });

  test('a non-regime machine still credits cash for burn', () => {
    const base = matureState();
    const state: FarmState = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map(
          ({ fuelTankL: _tank, ...machine }) => machine,
        ),
      },
    };
    const after = postWorkOrderCosts(state, harvestOrder(state, {}), 20, 0);
    const posting = after.ledger.postings.at(-1);
    expect(
      posting?.entries.some(
        (entry) => entry.accountId === 'cash' && entry.direction === 'credit',
      ),
    ).toBe(true);
    expect(
      posting?.entries.some(
        (entry) =>
          entry.accountId === 'inventory' && entry.direction === 'credit',
      ),
    ).toBe(false);
  });
});

describe('CC7-010: observation fuel panel reads the on-board tank', () => {
  interface FuelPanel {
    readonly lowReserveCount: number;
    readonly enablingTool: string;
    readonly machines: readonly { readonly reserveL: number }[];
  }

  function withFuelLitres(state: FarmState, litres: number): FarmState {
    return {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          machine.fuelTankL === undefined
            ? machine
            : { ...machine, fuelTankL: litres },
        ),
      },
    };
  }

  function fuelPanel(state: FarmState): FuelPanel {
    const observation = buildObservation(state) as unknown as {
      readonly v6?: { readonly fuel: FuelPanel };
    };
    const panel = observation.v6?.fuel;
    if (panel === undefined) throw new Error('missing v6 fuel panel');
    return panel;
  }

  test('a tank at the reserve floor raises the refuel hint', () => {
    const panel = fuelPanel(withFuelLitres(matureState(), 5));
    expect(panel.lowReserveCount).toBeGreaterThanOrEqual(1);
    expect(panel.enablingTool).toBe('refuel');
    expect(panel.machines.some((row) => row.reserveL === 5)).toBe(true);
  });

  test('a filled tank reports no low reserves', () => {
    expect(fuelPanel(withFuelLitres(matureState(), 100)).lowReserveCount).toBe(
      0,
    );
  });
});
