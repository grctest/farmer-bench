/** Acceptance regressions for the planter_8row findings (F-01..F-11). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  planterSeedErrorPct,
  unevenEmergencePenaltyPct,
} from '../../../src/farmbench/engine/calibration.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { machinePhysicsForOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { dayOrdinal } from '../../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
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

/** Stand produced by a plant completion with a given planter calibration. */
function standFor(calibrated: boolean) {
  const state = baseState();
  const unit = fleetUnit(state, 'planter_8row');
  const day = 120;
  const stamped = {
    ...unit,
    calibrationDays: {
      ...(unit.calibrationDays ?? {}),
      ...(calibrated
        ? { planter: dayOrdinal(state.clock.yearIndex, day) }
        : {}),
    },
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
    expect(dataOf(activated)['enablingTool']).toBe('configure_machine');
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
    const order = {
      ...plantOrder(staged, tractor.machineId),
      configuredAttachmentId: 'planter_8row',
    };
    expect(machinePhysicsForOrder(staged, order).implementWeightKg).toBe(250);
  });

  test('a caller-supplied weight wins and an unweighted order stays neutral', () => {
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
    const order = {
      ...plantOrder(staged, tractor.machineId),
      configuredAttachmentId: 'planter_8row',
      effectData: {
        kind: 'plant_crop' as const,
        cropId: 'corn',
        seedUnits: 33_500 * (staged.fields[0]?.acres ?? 0),
        seedUnit: 'seeds/ac',
        populationFactor: 1,
        implementWeightKg: 40,
      },
    };
    expect(machinePhysicsForOrder(staged, order).implementWeightKg).toBe(40);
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
    const state = baseState();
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
    const state = baseState();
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
    const state = baseState();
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
    const state = baseState();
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
    expect(planter?.coldStartRiskPct).toBeNull();
    expect(tractor?.coldStartRiskPct).not.toBeNull();
  });
});
