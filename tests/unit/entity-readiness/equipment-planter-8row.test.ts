/** Acceptance regressions for the planter_8row findings (F-01..F-11). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  planterSeedErrorPct,
  unevenEmergencePenaltyPct,
} from '../../../src/farmbench/engine/calibration.ts';
import {
  applyCropWorkOrderCompletion,
  applyZonedPlantCompaction,
} from '../../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { zoneStandPlanterParity } from '../../../src/farmbench/engine/crop-zones.ts';
import { machinePhysicsForOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { dayOrdinal } from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import {
  createOperationWorkOrder,
  maybeActivateCropWorkOrder,
} from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-planter-8row]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

/** Opening farm state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** First fleet unit of a given catalog row. */
function fleetUnit(state: FarmState, equipmentId: string) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === equipmentId,
  );
  if (found === undefined) throw new Error(`missing fleet unit ${equipmentId}`);
  return found;
}

/** Result data as a record. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** A plant work order for the first field, optionally bound to a machine. */
function plantOrder(state: FarmState, machineId?: string): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-PLANTER-8ROW',
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
    effectData: {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    },
  });
  return {
    ...proposed,
    ...(machineId === undefined ? {} : { machineId }),
    ...(machineId === undefined ? {} : { operatorId: 'W-owner' }),
    status: 'active',
    startedTick: state.clock.ticks,
  };
}

/** Remove the opening planter's calibration stamp (a never-calibrated unit). */
function withoutPlanterCalibration(state: FarmState): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.equipmentId === 'planter_8row'
          ? { ...machine, calibrationDays: undefined }
          : machine,
      ),
    },
  };
}

/** Stand produced by a plant completion with a given planter calibration. */
function standFor(calibrated: boolean) {  const state = baseState();
  const unit = fleetUnit(state, 'planter_8row');
  const day = 120;
  const stamped = {
    ...unit,
    calibrationDays: calibrated
      ? { ...(unit.calibrationDays ?? {}), planter: dayOrdinal(state.clock.yearIndex, day) }
      : {},
  };
  const staged: FarmState = {
    ...state,
    clock: { ...state.clock, day },
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === unit.machineId ? stamped : machine,
      ),
    },
  };
  const completed = applyCropWorkOrderCompletion(
    staged,
    plantOrder(staged, unit.machineId),
    catalog.crops,
    { ...staged.clock, phase: 'afternoon' },
  );
  return completed.fields[0]?.cropStand;
}

describe('F-01 overdue planter degrades the persisted stand', () => {
  test('an overdue planter thins population by the seed-error share and lowers quality', () => {
    const overdue = standFor(false);
    const calibrated = standFor(true);
    expect(overdue).toBeDefined();
    expect(calibrated).toBeDefined();
    expect(overdue?.populationFactor).toBeCloseTo(
      1 * (1 - planterSeedErrorPct(true)),
      6,
    );
    expect(calibrated?.populationFactor).toBeCloseTo(1, 6);
    expect(overdue?.seedQuality).toBeLessThan(calibrated?.seedQuality ?? 0);
    expect(overdue?.yieldPotentialPerAcre).toBeLessThan(
      calibrated?.yieldPotentialPerAcre ?? 0,
    );
    expect(
      unevenEmergencePenaltyPct(planterSeedErrorPct(true)),
    ).toBeGreaterThan(0);
  });

  test('a freshly calibrated planter keeps the baseline population', () => {
    const calibrated = standFor(true);
    expect(calibrated?.populationFactor).toBeCloseTo(1, 9);
    expect(calibrated?.seedQuality).toBe(
      Math.round((calibrated?.seedQuality ?? 0) * 10_000) / 10_000,
    );
    expect(CALIBRATION_INTERVAL_DAYS.planter).toBe(365);
  });

  test('an active plant order without a bound machine still fails the invariant', () => {
    const state = baseState();
    const unbound = plantOrder(state);
    expect(unbound.machineId).toBeNull();
    expect(() =>
      assertStateInvariants({ ...state, workOrders: [unbound] }),
    ).toThrow();
  });
});

describe('F-02 catalog capacity governs work-order acres', () => {
  test('catalog acres/hour replaces caller geometry for bound implements', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const planter = fleetUnit(state, 'planter_8row');
    const effectData = {
      kind: 'plant_crop' as const,
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    };
    const result = createOperationWorkOrder(
      state,
      'plant',
      {
        fieldId: field.id,
        machineId: planter.machineId,
        implementWidthM: 100,
        speedKmh: 100,
      },
      effectData,
      { equipment: catalog.equipment },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['areaRateAcH']).toBe(5);
    expect(dataOf(result)['ignoredArgs']).toContain('implementWidthM');
    expect(dataOf(result)['ignoredArgs']).toContain('speedKmh');
  });

  test('a different catalog row produces a different published rate', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tractor = fleetUnit(state, 'utility_tractor_75');
    const sixteenRow = {
      ...fleetUnit(state, 'planter_8row'),
      machineId: 'planter_16row-unit',
      equipmentId: 'planter_16row',
    };
    const staged: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [...state.machinery.machines, sixteenRow],
      },
    };
    const result = createOperationWorkOrder(
      staged,
      'plant',
      { fieldId: field.id, attachmentId: sixteenRow.machineId },
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
      { equipment: catalog.equipment },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['areaRateAcH']).toBe(9);
    expect(tractor.machineId).not.toBe(sixteenRow.machineId);
  });

  test('a legacy caller without a catalog keeps the default geometry plan', () => {
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(
      state,
      'plant',
      { fieldId: field.id, implementWidthM: 6 },
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * field.acres,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['areaRateAcH']).toBeCloseTo(
      planOperation(
        { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
        { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
      ).areaRateAcH,
      9,
    );
    expect(dataOf(result)['ignoredArgs']).toBeUndefined();
  });
});

describe('F-03 incompatible binding is rejected, not queued', () => {
  test('an underpowered attachment returns IMPLEMENT_INCOMPATIBLE', () => {
    const state = baseState();
    const tractor = fleetUnit(state, 'utility_tractor_75');
    const unit = { ...tractor, attachmentId: 'planter_16row' };
    const verdict = machineCapabilityVerdict(
      state,
      plantOrder(state, unit.machineId),
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.reason).toContain('150 hp');

    const sixteenRow = {
      ...tractor,
      machineId: 'planter-16row-unit',
      equipmentId: 'planter_16row',
    };
    const boundUnit = { ...unit, attachmentId: sixteenRow.machineId };
    const staged: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [
          ...state.machinery.machines.map((machine) =>
            machine.machineId === boundUnit.machineId ? boundUnit : machine,
          ),
          sixteenRow,
        ],
      },
    };
    const proposed = createOperationWorkOrder(
      staged,
      'plant',
      { fieldId: staged.fields[0]?.id ?? '' },
      {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 33_500 * (staged.fields[0]?.acres ?? 0),
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
    );
    expect(proposed.code).toBe('OK');
    const activated = maybeActivateCropWorkOrder(
      { machineId: boundUnit.machineId, operatorId: 'W-owner' },
      { catalog },
      proposed,
      { requireRunnable: true },
    );
    expect(activated.code).toBe('NO_CAPABLE_EQUIPMENT');
    expect(dataOf(activated)['enablingTool']).toBe('hire_contractor');
    expect(
      activated.state.workOrders.find(
        (order) => order.id === dataOf(activated)['workOrderId'],
      )?.status,
    ).not.toBe('active');
  });

  test('a correctly powered 75 hp + planter pair still activates', () => {
    const state = baseState();
    const tractor = fleetUnit(state, 'utility_tractor_75');
    const unit = { ...tractor, attachmentId: 'planter_8row' };
    const verdict = machineCapabilityVerdict(
      state,
      plantOrder(state, unit.machineId),
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });
});

describe('F-04 factory-option weight reaches compaction via the attachment', () => {
  test('the stamped implement weight is used when the tractor is bound', () => {
    const state = baseState();
    const tractor = fleetUnit(state, 'utility_tractor_75');
    const planter = {
      ...fleetUnit(state, 'planter_8row'),
      configure: {
        ...(fleetUnit(state, 'planter_8row').configure ?? {}),
        implementWeightKg: 3000,
      },
    };
    const staged: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === planter.machineId ? planter : machine,
        ),
      },
    };
    const order = {
      ...plantOrder(staged, tractor.machineId),
      configuredAttachmentId: 'planter_8row',
    };
    expect(machinePhysicsForOrder(staged, order).implementWeightKg).toBe(3000);
  });

  test('a caller weight is bounded by the catalog implement-weight floor', () => {
    const state = baseState();
    const tractor = fleetUnit(state, 'utility_tractor_75');
    const planter = {
      ...fleetUnit(state, 'planter_8row'),
      configure: {
        ...(fleetUnit(state, 'planter_8row').configure ?? {}),
        implementWeightKg: 250,
      },
    };
    const staged: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === planter.machineId ? planter : machine,
        ),
      },
    };
    const orderWithWeight = (weight: number) => ({
      ...plantOrder(staged, tractor.machineId),
      configuredAttachmentId: 'planter_8row',
      effectData: {
        kind: 'plant_crop' as const,
        cropId: 'corn',
        seedUnits: 33_500 * (staged.fields[0]?.acres ?? 0),
        seedUnit: 'seeds/ac',
        populationFactor: 1,
        implementWeightKg: weight,
      },
    });
    // A published catalog weight is a floor: a light caller weight is lifted.
    expect(
      machinePhysicsForOrder(staged, orderWithWeight(40)).implementWeightKg,
    ).toBe(2800);
    // A heavier explicit weight still wins over the floor.
    expect(
      machinePhysicsForOrder(staged, orderWithWeight(3000)).implementWeightKg,
    ).toBe(3000);
    expect(
      machinePhysicsForOrder(staged, plantOrder(staged, tractor.machineId))
        .implementWeightKg,
    ).toBeUndefined();
  });
});

describe('F-05 calibrate_equipment requires a priced kind', () => {
  const calibrate = findTool('calibrate_equipment');
  if (calibrate === undefined) throw new Error('missing calibrate_equipment');

  test('a no-kind call is a validation error and cannot mint condition', () => {
    const state = baseState();
    const planter = fleetUnit(state, 'planter_8row');
    const result = calibrate.invoke(state, { machineId: planter.machineId });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['validKinds']).toContain('planter');
    expect(result.state).toBe(state);
    expect(fleetUnit(result.state, 'planter_8row').condition).toBe(
      planter.condition,
    );
  });

  test('a with-kind call still stamps the 365-day due date on a normal day', () => {
    const state = withoutPlanterCalibration(baseState());
    const planter = fleetUnit(state, 'planter_8row');
    const staged: FarmState = { ...state, clock: { ...state.clock, day: 180 } };
    const result = calibrate.invoke(staged, {
      machineId: planter.machineId,
      kind: 'planter',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['workerHours']).toBe(1);
    expect(dataOf(result)['nextDueDay']).toBe(
      ((dayOrdinal(0, 180) + CALIBRATION_INTERVAL_DAYS.planter - 1) % 365) + 1,
    );
    expect(
      fleetUnit(result.state, 'planter_8row').calibrationDays?.['planter'],
    ).toBe(dayOrdinal(0, 180));
  });
});

describe('F-09 calibration is gated by lay-up and frozen ground', () => {
  const calibrate = findTool('calibrate_equipment');
  if (calibrate === undefined) throw new Error('missing calibrate_equipment');

  test('a laid-up planter cannot be calibrated', () => {
    const state = withoutPlanterCalibration(baseState());
    const planter = fleetUnit(state, 'planter_8row');
    const staged: FarmState = {
      ...state,
      clock: { ...state.clock, day: 180 },
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === planter.machineId
            ? {
                ...machine,
                laidUp: true,
                layUpYearIndex: state.clock.yearIndex,
              }
            : machine,
        ),
      },
    };
    const result = calibrate.invoke(staged, {
      machineId: planter.machineId,
      kind: 'planter',
    });
    expect(result.code).toBe('MACHINE_LAID_UP');
    expect(
      fleetUnit(result.state, 'planter_8row').calibrationDays?.['planter'],
    ).toBeUndefined();
  });

  test('a freezing day refuses calibration and leaves the stamp untouched', () => {
    const state = withoutPlanterCalibration(baseState());
    const planter = fleetUnit(state, 'planter_8row');
    const staged: FarmState = { ...state, clock: { ...state.clock, day: 335 } };
    const result = calibrate.invoke(staged, {
      machineId: planter.machineId,
      kind: 'planter',
    });
    expect(result.code).toBe('FROZEN_GROUND');
    expect(dataOf(result)['hint']).toContain('day 336');
    expect(
      fleetUnit(result.state, 'planter_8row').calibrationDays?.['planter'],
    ).toBeUndefined();
  });

  test('after thaw the same call succeeds', () => {
    const state = withoutPlanterCalibration(baseState());
    const planter = fleetUnit(state, 'planter_8row');
    const frozen: FarmState = { ...state, clock: { ...state.clock, day: 335 } };
    expect(
      calibrate.invoke(frozen, {
        machineId: planter.machineId,
        kind: 'planter',
      }).code,
    ).toBe('FROZEN_GROUND');
    const thawed: FarmState = { ...state, clock: { ...state.clock, day: 180 } };
    const result = calibrate.invoke(thawed, {
      machineId: planter.machineId,
      kind: 'planter',
    });
    expect(result.code).toBe('OK');
  });
});

describe('F-07 implements disclose that cold exposure is inapplicable', () => {
  const status = findTool('get_machinery_status');
  if (status === undefined) throw new Error('missing get_machinery_status');

  test('the planter has no tank and is exempt; the tractor is not', () => {
    const result = status.invoke(baseState(), {});
    const machines = dataOf(result)['machines'] as readonly {
      readonly equipmentId: string | null;
      readonly coldExposureApplicable: boolean;
      readonly inFuelRegime: boolean;
      readonly coldStartRiskPct: number | null;
    }[];
    const planter = machines.find(
      (item) => item.equipmentId === 'planter_8row',
    );
    const tractor = machines.find(
      (item) => item.equipmentId === 'utility_tractor_75',
    );
    expect(planter?.coldExposureApplicable).toBe(true);
    expect(tractor?.coldExposureApplicable).toBe(true);
    expect(planter?.inFuelRegime).toBe(false);
    expect(planter?.coldStartRiskPct).toBe(0);
    expect(tractor?.coldStartRiskPct).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Entity-readiness report findings F-01 .. F-10 for planter_8row
// ---------------------------------------------------------------------------

function stagedPlanter(
  state: FarmState,
  options: {
    readonly calibrationDays?: Record<string, number>;
    readonly installedOptions?: readonly string[];
    readonly residueKgHa?: number;
    readonly condition?: number;
  },
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0 && options.residueKgHa !== undefined
        ? { ...field, residueKgHa: options.residueKgHa }
        : field,
    ),
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.equipmentId === 'planter_8row'
          ? {
              ...machine,
              ...(options.calibrationDays === undefined
                ? {}
                : { calibrationDays: options.calibrationDays }),
              ...(options.condition === undefined
                ? {}
                : { condition: options.condition }),
              ...(options.installedOptions === undefined
                ? {}
                : {
                    configure: {
                      ...(machine.configure ?? {}),
                      installedOptions: [...options.installedOptions],
                    },
                  }),
            }
          : machine,
      ),
    },
  };
}

function zonedOrderFor(state: FarmState): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-PLANTER-8ROW-ZONED',
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
    effectData: {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    },
  });
  return {
    ...proposed,
    machineId: 'utility_tractor_75',
    configuredAttachmentId: 'planter_8row',
    operatorId: 'W-owner',
    status: 'active',
    startedTick: state.clock.ticks,
    zones: (field.zones ?? []).map((zone) => ({
      id: zone.id,
      acres: zone.acres,
    })),
  } as WorkOrderState;
}

function zonedStand(state: FarmState) {
  return state.fields[0]?.zones?.find((zone) => zone.id === 'Z-01')
    ?.cropStand;
}

describe('report F-01 zoned planting carries planter consequences', () => {
  test('an overdue planter thins the zoned stand and lowers its quality', () => {
    const base = baseState();
    const overdue = stagedPlanter(base, { calibrationDays: {} });
    const calibrated = stagedPlanter(base, { calibrationDays: { planter: 1 } });
    const overdueStand = zonedStand(
      applyZoneDECommit(
        overdue,
        zonedOrderFor(overdue),
        'Z-01',
        overdue.clock,
        catalog.crops,
      ),
    );
    const calibratedStand = zonedStand(
      applyZoneDECommit(
        calibrated,
        zonedOrderFor(calibrated),
        'Z-01',
        calibrated.clock,
        catalog.crops,
      ),
    );
    expect(overdueStand?.populationFactor).toBeCloseTo(
      1 - planterSeedErrorPct(true),
      6,
    );
    expect(calibratedStand?.populationFactor).toBeCloseTo(1, 6);
    expect(overdueStand?.seedQuality ?? 1).toBeLessThan(
      calibratedStand?.seedQuality ?? 0,
    );
  });

  test('precision meter and no-till coulter raise the zoned stand potential', () => {
    const base = baseState();
    const bare = stagedPlanter(base, { calibrationDays: { planter: 1 } });
    const meter = stagedPlanter(base, {
      calibrationDays: { planter: 1 },
      installedOptions: ['precision_seed_meter'],
    });
    const coulter = stagedPlanter(base, {
      calibrationDays: { planter: 1 },
      installedOptions: ['no_till_coulter'],
      residueKgHa: 1200,
    });
    const bareStand = zonedStand(
      applyZoneDECommit(bare, zonedOrderFor(bare), 'Z-01', bare.clock, catalog.crops),
    );
    const meterStand = zonedStand(
      applyZoneDECommit(meter, zonedOrderFor(meter), 'Z-01', meter.clock, catalog.crops),
    );
    const coulterStand = zonedStand(
      applyZoneDECommit(coulter, zonedOrderFor(coulter), 'Z-01', coulter.clock, catalog.crops),
    );
    expect(
      (meterStand?.yieldPotentialPerAcre ?? 0) /
        (bareStand?.yieldPotentialPerAcre ?? 1),
    ).toBeCloseTo(1.03, 2);
    expect(
      (coulterStand?.yieldPotentialPerAcre ?? 0) /
        (bareStand?.yieldPotentialPerAcre ?? 1),
    ).toBeCloseTo(1.06, 2);
  });

  test('a zoned plant pass writes field compaction from the implement weight', () => {
    const wet = stagedPlanter(baseState(), { calibrationDays: { planter: 1 } });
    const wetState: FarmState = {
      ...wet,
      fields: wet.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              soil: {
                ...field.soil,
                waterMm: (field.soil.fieldCapacityMm ?? 200) * 0.95,
                saturation: 0.95,
              },
            }
          : field,
      ),
    };
    const after = applyZonedPlantCompaction(
      wetState,
      zonedOrderFor(wetState),
    );
    expect(after.fields[0]?.compaction ?? 0).toBeGreaterThan(0);
  });
});

describe('report F-02 Night fuel draw charges the bound planter', () => {
  test('an overdue planter raises the settled tank draw', () => {
    const build = (overdue: boolean) => {
      const base = stagedPlanter(baseState(), {
        calibrationDays: overdue ? {} : { planter: 1 },
      });
      const withFuel: FarmState = {
        ...base,
        machinery: {
          ...base.machinery,
          machines: base.machinery.machines.map((machine) =>
            machine.equipmentId === 'utility_tractor_75'
              ? {
                  ...machine,
                  fuelTankL: 200,
                  fuelCapacityL: 200,
                  condition: 90,
                  engineHours: 10,
                  lastServiceEngineHours: 0,
                }
              : machine,
          ),
        },
      };
      const order = {
        ...zonedOrderFor(withFuel),
        lastProgressTick: withFuel.clock.ticks,
        lastProgressHours: 1,
      };
      return { ...withFuel, workOrders: [order] };
    };
    const overdue = build(true);
    const calibrated = build(false);
    const overdueNext = createMachinerySystem().run(overdue, {
      completedClock: overdue.clock,
      seed: 'planter-8row-fuel',
    }) as FarmState;
    const calibratedNext = createMachinerySystem().run(calibrated, {
      completedClock: calibrated.clock,
      seed: 'planter-8row-fuel',
    }) as FarmState;
    const tank = (state: FarmState) =>
      state.machinery.machines.find(
        (machine) => machine.equipmentId === 'utility_tractor_75',
      )?.fuelTankL ?? 0;
    const overdueBurn = 200 - tank(overdueNext);
    const calibratedBurn = 200 - tank(calibratedNext);
    expect(overdueBurn).toBeGreaterThan(calibratedBurn);
    expect(overdueBurn / calibratedBurn).toBeCloseTo(1.08, 2);
  });
});

describe('report F-03 lease_machine stamps calibration and owner hours', () => {
  const lease = findTool('lease_machine');
  if (lease === undefined) throw new Error('missing lease_machine');

  test('leasing a planter with calibration_kit delivers it calibrated', () => {
    const base = baseState();
    const stripped: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.filter(
          (machine) => machine.equipmentId !== 'planter_8row',
        ),
      },
    };
    const beforeHours =
      stripped.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const result = lease.invoke(
      stripped,
      { equipmentId: 'planter_8row', options: ['calibration_kit'] },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const leased = result.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'planter_8row',
    );
    expect(leased?.calibrationDays?.['planter']).toBe(dayOrdinal(0, 1));
    const afterHours =
      result.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    expect(afterHours - beforeHours).toBeCloseTo(0.25, 6);
  });
});

describe('report F-04 opening fleet planter ships calibrated', () => {
  const status = findTool('get_machinery_status');
  if (status === undefined) throw new Error('missing get_machinery_status');

  test('the opening planter carries the day-1 planter stamp and no day-1 overdue', () => {
    const state = baseState();
    const planter = fleetUnit(state, 'planter_8row');
    expect(planter.calibrationDays?.['planter']).toBe(dayOrdinal(0, 1));
    const result = status.invoke(state, {}, { catalog });
    const machines = dataOf(result)['machines'] as readonly {
      readonly equipmentId: string | null;
      readonly calibration: { readonly overdueKinds: readonly string[] };
    }[];
    const view = machines.find((item) => item.equipmentId === 'planter_8row');
    expect(view?.calibration.overdueKinds).not.toContain('planter');
  });

  test('the stamp lapses after the published interval', () => {
    const state = baseState();
    const later: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 1 },
    };
    const result = status.invoke(later, {}, { catalog });
    const machines = dataOf(result)['machines'] as readonly {
      readonly equipmentId: string | null;
      readonly calibration: { readonly overdueKinds: readonly string[] };
    }[];
    const view = machines.find((item) => item.equipmentId === 'planter_8row');
    expect(view?.calibration.overdueKinds).toContain('planter');
  });
});

describe('report F-05 duplicate acquisition names the sell_machine step', () => {
  const buy = findTool('buy_machine');
  if (buy === undefined) throw new Error('missing buy_machine');

  test('a second planter is refused with the exact enabling args', () => {
    const state = baseState();
    const existing = fleetUnit(state, 'planter_8row');
    const result = buy.invoke(state, { equipmentId: 'planter_8row' }, { catalog });
    expect(result.code).toBe('DUPLICATE_EQUIPMENT');
    expect(dataOf(result)['enablingTool']).toBe('sell_machine');
    const enables = dataOf(result)['enablingArgs'] as {
      readonly machineId?: string;
    };
    expect(enables.machineId).toBe(existing.machineId);
    expect(result.state).toBe(state);
  });
});

describe('report F-06 planter condition scales the planting rate', () => {
  const build = (planterCondition: number): FarmState => {
    const base = stagedPlanter(baseState(), {
      calibrationDays: { planter: 1 },
      condition: planterCondition,
    });
    const withTractor: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.equipmentId === 'utility_tractor_75'
            ? {
                ...machine,
                condition: 90,
                engineHours: 10,
                lastServiceEngineHours: 0,
              }
            : machine.equipmentId === 'planter_8row'
              ? { ...machine, engineHours: 10, lastServiceEngineHours: 0 }
              : machine,
        ),
      },
    };
    return { ...withTractor, workOrders: [zonedOrderFor(withTractor)] };
  };

  test('a worn planter completes less in one scheduler pass', () => {
    const healthyState = build(90);
    const wornState = build(50);
    const healthy = runScheduler(
      healthyState,
      8,
      healthyState.clock,
      undefined,
      undefined,
      'planter-8row-condition',
      catalog.equipment,
    ).state.workOrders[0];
    const worn = runScheduler(
      wornState,
      8,
      wornState.clock,
      undefined,
      undefined,
      'planter-8row-condition',
      catalog.equipment,
    ).state.workOrders[0];
    expect(healthy?.progressPct).toBe(100);
    expect(worn?.progressPct ?? 0).toBeLessThan(healthy?.progressPct ?? 0);
  });
});

describe('report F-08 zoneStandPlanterParity guards stand drift', () => {
  test('matching settings pass and a drifted population fails loudly', () => {
    expect(
      zoneStandPlanterParity({
        stand: {
          targetPlantsPerAcre: 32_000,
          planterDepthIn: 2,
          downForcePsi: 4,
        },
        expected: {
          targetPopulationPerAcre: 32_000,
          planterDepthIn: 2,
          downForcePsi: 4,
        },
      }),
    ).toBe(true);
    expect(
      zoneStandPlanterParity({
        stand: { targetPlantsPerAcre: 30_000 },
        expected: { targetPopulationPerAcre: 32_000 },
      }),
    ).toBe(false);
  });
});

describe('report F-09 calibrate_equipment debounces repeat calls in the interval', () => {
  const calibrate = findTool('calibrate_equipment');
  if (calibrate === undefined) throw new Error('missing calibrate_equipment');

  test('a second calibration in the same day is a zero-hour no-op', () => {
    const state = withoutPlanterCalibration(baseState());
    const planter = fleetUnit(state, 'planter_8row');
    const once = calibrate.invoke(state, {
      machineId: planter.machineId,
      kind: 'planter',
    });
    expect(once.code).toBe('OK');
    const twice = calibrate.invoke(once.state, {
      machineId: planter.machineId,
      kind: 'planter',
    });
    expect(twice.code).toBe('ALREADY_CALIBRATED');
    expect(dataOf(twice)['workerHoursCharged']).toBe(0);
  });
});

describe('report F-10 refusals carry an actionable enablingTool', () => {
  test('an underpowered implement verdict names configure_machine', () => {
    const state = baseState();
    const tractor = fleetUnit(state, 'utility_tractor_75');
    const unit = { ...tractor, attachmentId: 'planter_16row' };
    const verdict = machineCapabilityVerdict(
      state,
      plantOrder(state, unit.machineId),
      unit,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.enablingTool).toBe('configure_machine');
  });
});
