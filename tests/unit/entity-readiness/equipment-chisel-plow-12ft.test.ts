/** Acceptance regressions for the chisel plow (12 ft) findings (CP12-001..016). */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CALIBRATION_KINDS } from '../../../src/farmbench/engine/calibration.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  applyFieldOperationCompletion,
  machinePhysicsForOrder,
  tillPassQuality,
} from '../../../src/farmbench/engine/crop-operations.ts';
import {
  buyMachine,
  duplicateEquipmentAcquisition,
} from '../../../src/farmbench/engine/equipment-acquisition.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accumulateMachineOdometerKm,
  checkMachineConfigure,
  dayOrdinal,
  machineMaintenanceCostCents,
  machineOdometerKm,
  machineServiceOverdue,
  machineWorkRateFactor,
  weatherWearMultiplier,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import {
  areaRateAcHFor,
  planOperation,
} from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { compactionUplift } from '../../../src/farmbench/engine/soil-grading.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-chisel-plow-12ft]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };

type State = ReturnType<typeof buildStartingState>;

const PLOW = 'chisel_plow_12ft';
const TRACTOR_150 = 'row_crop_tractor_150';
const TRACTOR_75 = 'utility_tractor_75';

/** Opening farm state. */
function baseState(): State {
  return buildStartingState(catalog);
}

/** Fleet machine by catalog equipment id. */
function owned(state: State, equipmentId: string) {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === equipmentId,
  );
  if (found === undefined) throw new Error(`missing ${equipmentId}`);
  return found;
}

/** First field of the opening state. */
function firstField(state: State) {
  const found = state.fields[0];
  if (found === undefined) throw new Error('missing field');
  return found;
}

/** Minimal till work order, optionally bound and progressed. */
function tillOrder(
  state: State,
  overrides: Partial<WorkOrderState> = {},
): WorkOrderState {
  const field = firstField(state);
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 3.7, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const proposed = createWorkOrder({
    id: 'WO-CP12',
    operation: 'till',
    fieldId: field.id,
    acres: field.acres,
    plan,
    priority: 0,
    createdTick: state.clock.ticks,
  });
  return { ...proposed, ...overrides };
}

/** State with a given condition on the opening plow. */
function withPlowCondition(state: State, condition: number): State {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.equipmentId === PLOW ? { ...machine, condition } : machine,
      ),
    },
  };
}

/** State with a workable, compacted, residue-bearing first field. */
function withWorkableField(state: State): State {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            compaction: 0.6,
            residueKgHa: 1_000,
            weedSeedbank: 0.3,
            soil: { ...field.soil, saturation: 0.5 },
          }
        : field,
    ),
  };
}

/** Direct tool payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Source text for wiring-only regressions. */
function source(relativePath: string): string {
  return readFileSync(
    new URL(`../../../src/farmbench/${relativePath}`, import.meta.url),
    'utf8',
  );
}

describe('CP12-001 calibrate cannot mint condition or NAV without a priced kind', () => {
  test('a no-kind call is rejected and leaves resale untouched', async () => {
    const session = createSession(await createRun({ seed: 'cp12-calibrate' }));
    const before = owned(session.run.state, PLOW);
    const result = await invokeTool(session, 'calibrate_equipment', {
      machineId: before.machineId,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const after = owned(session.run.state, PLOW);
    expect(after.condition).toBe(before.condition);
    expect(after.resaleValueCents).toBe(before.resaleValueCents);
  });

  test('repeated no-kind calls across rounds still cannot raise resale', async () => {
    const session = createSession(
      await createRun({ seed: 'cp12-calibrate-repeat' }),
    );
    const plowId = owned(session.run.state, PLOW).machineId;
    const basis = owned(session.run.state, PLOW).resaleValueCents;
    for (let i = 0; i < 5; i += 1) {
      await invokeTool(session, 'calibrate_equipment', {
        machineId: plowId,
        callId: `cp12-call-${i}`,
      });
    }
    expect(owned(session.run.state, PLOW).resaleValueCents).toBe(basis);
  });
});

describe('CP12-002 till binds a capable power unit with the plow attached', () => {
  test('a 150 hp tractor plus the 150 hp plow passes the gate', () => {
    const state = baseState();
    const order = tillOrder(state, { configuredAttachmentId: PLOW });
    const verdict = machineCapabilityVerdict(
      state,
      order,
      owned(state, TRACTOR_150),
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('no attachment and a 75 hp tractor are both rejected', () => {
    const state = baseState();
    const tractor = owned(state, TRACTOR_150);
    const bare = machineCapabilityVerdict(
      state,
      tillOrder(state),
      tractor,
      catalogView,
    );
    expect(bare.ok).toBe(false);
    expect(['NO_CAPABLE_EQUIPMENT', 'IMPLEMENT_INCOMPATIBLE']).toContain(
      bare.code,
    );

    const underpowered = machineCapabilityVerdict(
      state,
      tillOrder(state, { configuredAttachmentId: PLOW }),
      owned(state, TRACTOR_75),
      catalogView,
    );
    expect(underpowered.ok).toBe(false);
    expect(underpowered.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(underpowered.data.reason).toContain('150 hp');
  });
});

describe('CP12-003 the attached plow condition drives soil work', () => {
  test('a fresh plow incorporates more residue and relieves more compaction', () => {
    const clean = withWorkableField(withPlowCondition(baseState(), 90));
    const worn = withWorkableField(withPlowCondition(baseState(), 60));
    const order = tillOrder(clean, { configuredAttachmentId: PLOW });
    const freshResult = applyFieldOperationCompletion(
      clean,
      order,
      clean.clock,
    );
    const wornResult = applyFieldOperationCompletion(worn, order, worn.clock);
    expect(freshResult.fields[0]?.compaction ?? 1).toBeLessThan(
      wornResult.fields[0]?.compaction ?? 1,
    );
    expect(freshResult.fields[0]?.residueKgHa ?? 0).toBeLessThan(
      wornResult.fields[0]?.residueKgHa ?? 0,
    );
  });

  test('a grounded plow is refused and an unattached order has no attachment factor', () => {
    const state = baseState();
    const grounded = withPlowCondition(state, 0);
    const verdict = machineCapabilityVerdict(
      grounded,
      tillOrder(grounded, { configuredAttachmentId: PLOW }),
      owned(grounded, PLOW),
      catalogView,
    );
    expect(verdict.code).toBe('MACHINE_OUT_OF_SERVICE');
    expect(
      machinePhysicsForOrder(state, tillOrder(state)).conditionFactor,
    ).toBeUndefined();
  });
});

describe('CP12-004 depth and pass count are bounded and change the pass', () => {
  test('a deep two-pass order is created and outranks a shallow pass', () => {
    const state = baseState();
    const created = createOperationWorkOrder(
      state,
      'till',
      { fieldId: firstField(state).id, depthCm: 20, passes: 2 },
      undefined,
      catalog,
    );
    expect(created.code).toBe('OK');
    const order = created.state.workOrders.at(-1);
    expect(order?.effectData?.kind).toBe('till_soil');
    expect(tillPassQuality(20, 2)).toBeGreaterThan(tillPassQuality(5, 1));
  });

  test('zero, out-of-range depth and too many passes are rejected', () => {
    const state = baseState();
    const fieldId = firstField(state).id;
    for (const args of [
      { fieldId, depthCm: 0 },
      { fieldId, depthCm: 25 },
      { fieldId, passes: 4 },
    ]) {
      const result = createOperationWorkOrder(
        state,
        'till',
        args,
        undefined,
        catalog,
      );
      expect(result.code).toBe('VALIDATION_ERROR');
    }
  });
});

describe('CP12-005 wear settles on the attached implement too', () => {
  function workedState(state: State, attachmentId?: string): State {
    const order = tillOrder(state, {
      machineId: owned(state, TRACTOR_150).machineId,
      operatorId: 'W-owner',
      status: 'active',
      lastProgressTick: state.clock.ticks,
      lastProgressHours: 2,
      ...(attachmentId === undefined
        ? {}
        : { configuredAttachmentId: attachmentId }),
    });
    return { ...state, workOrders: [order] };
  }

  test('the plow loses condition while it is the bound attachment', () => {
    const state = baseState();
    const before = owned(state, PLOW).condition;
    const next = createMachinerySystem().run(workedState(state, PLOW), {
      completedClock: state.clock,
      seed: 'cp12-wear',
    }) as State;
    expect(owned(next, PLOW).condition).toBeLessThan(before);
  });

  test('an unattached order leaves the plow untouched', () => {
    const state = baseState();
    const before = owned(state, PLOW).condition;
    const next = createMachinerySystem().run(workedState(state), {
      completedClock: state.clock,
      seed: 'cp12-wear-none',
    }) as State;
    expect(owned(next, PLOW).condition).toBe(before);
  });
});

describe('CP12-006 leased plows leave the fleet at expiry and cannot be sold', () => {
  const leased = {
    machineId: 'M-CP12-LEASE',
    equipmentId: PLOW,
    condition: 100,
    engineHours: 0,
    resaleValueCents: 0,
    leased: true,
    leaseExpiryYearIndex: 0,
    leaseExpiryDay: 10,
    winterExposureEligible: true,
  };

  function staged(day: number): State {
    const state = baseState();
    const clock = clockAtTick((day - 1) * 4 + 3);
    return {
      ...state,
      clock,
      machinery: { machines: [...state.machinery.machines, leased] },
    };
  }

  test('an expired lease is repossessed at Night', () => {
    const state = staged(20);
    const next = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: 'cp12-lease',
    }) as State;
    expect(
      next.machinery.machines.some(
        (item) => item.machineId === leased.machineId,
      ),
    ).toBe(false);
  });

  test('a live lease stays in the fleet and sale/auction guards exist', () => {
    const state = staged(5);
    const next = createMachinerySystem().run(state, {
      completedClock: state.clock,
      seed: 'cp12-lease-live',
    }) as State;
    expect(
      next.machinery.machines.some(
        (item) => item.machineId === leased.machineId,
      ),
    ).toBe(true);
    expect(source('tools/registry/machinery.ts')).toContain(
      'machine.leased === true',
    );
    expect(source('tools/registry/machinery-auction.ts')).toContain(
      'machine.leased === true',
    );
  });
});

describe('CP12-007 yard repair enforces the skill floor and crew hours', () => {
  const worker = (skill: number, id: string) => ({
    id,
    role: 'general' as const,
    skill,
    hourlyWageCents: 1_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  });

  function staged(skill: number): State {
    const state = baseState();
    return {
      ...state,
      labour: {
        wagesPayableCents: 0,
        workers: [worker(skill, 'W-YARD')],
      },
    };
  }

  function invokeRepair(state: State, workerId: string) {
    const tool = findTool('repair_machine');
    if (tool === undefined) throw new Error('repair_machine missing');
    return tool.invoke(
      state,
      {
        machineId: owned(state, TRACTOR_75).machineId,
        vendor: 'yard',
        conditionGain: 20,
        workerId,
      },
      { catalog },
    );
  }

  test('a skilled hand gets the half-cash job with pay accrued', () => {
    const result = invokeRepair(staged(1.2), 'W-YARD');
    expect(result.code).toBe('OK');
    expect(dataOf(result)['costCents']).toBeGreaterThan(0);
    expect(
      result.state.labour?.workers.find(
        (candidate) => candidate.id === 'W-YARD',
      )?.payAccruedCents ?? 0,
    ).toBeGreaterThan(0);
  });

  test('an unskilled hand is refused before any cash or condition change', () => {
    const state = staged(0.3);
    const cash = state.finance.cashCents;
    const result = invokeRepair(state, 'W-YARD');
    expect(result.code).toBe('INSUFFICIENT_SKILL');
    expect(result.state).toBe(state);
    expect(result.state.finance.cashCents).toBe(cash);
  });
});

describe('CP12-008 maintenance preview matches the Night charge', () => {
  test('the preview is the shared published service quote', () => {
    const state = baseState();
    const machine = owned(state, TRACTOR_150);
    const tool = findTool('schedule_maintenance');
    if (tool === undefined) throw new Error('schedule_maintenance missing');
    const due = {
      ...machine,
      engineHours: 100,
      lastServiceEngineHours: 0,
      maintenanceScheduled: false,
    };
    const result = tool.invoke(
      {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((item) =>
            item.machineId === machine.machineId ? due : item,
          ),
        },
      },
      { machineId: machine.machineId },
      { catalog },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['costCents']).toBe(machineMaintenanceCostCents(due));
  });

  test('settlement uses the same helper as the preview', () => {
    expect(source('engine/machinery-system.ts')).toContain(
      'machineMaintenanceCostCents(machine)',
    );
  });
});

describe('CP12-009 attach/switch time is charged once to a live order', () => {
  test('checkMachineConfigure reports the 0.5 h / 4 km switch', () => {
    const check = checkMachineConfigure({
      powerHp: 150,
      requiredPowerHp: 150,
      implementCapabilities: ['till'],
      operation: 'till',
      nextAttachmentId: PLOW,
      switchTravelKmh: 8,
    });
    if (!check.ok) throw new Error('plow should configure');
    expect(check.switchHours).toBe(0.5);
    expect(check.switchKm).toBe(4);
  });

  test('activation and configure carry the hours into the order seam', () => {
    expect(source('tools/registry-work-order-activation.ts')).toContain(
      'switchHoursPending',
    );
    expect(source('tools/registry/machinery-configure.ts')).toContain(
      'switchHoursPending',
    );
  });
});

describe('CP12-010 implements have no phantom fuel tank', () => {
  test('the tractor refuels but the plow is refused with no tank', async () => {
    const run = await createRun({ seed: 'cp12-fuel' });
    const tractorId = owned(run.state, TRACTOR_150).machineId;
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        machinery: {
          machines: run.state.machinery.machines.map((machine) =>
            machine.machineId === tractorId
              ? { ...machine, fuelTankL: 100 }
              : machine,
          ),
        },
      },
    });
    const tractor = await invokeTool(session, 'refuel', {
      machineId: tractorId,
      litres: 50,
    });
    expect(tractor.code).toBe('OK');
    const plowId = owned(session.run.state, PLOW).machineId;
    const plow = await invokeTool(session, 'refuel', {
      machineId: plowId,
      litres: 100,
    });
    expect(['NO_FUEL_TANK', 'POWER_UNIT_REQUIRED']).toContain(plow.code);
    expect(owned(session.run.state, PLOW).fuelTankL).toBeUndefined();
  });

  test('catalog capacity is authoritative for null-capacity implements', () => {
    expect(source('tools/registry/machinery-logistics.ts')).toContain(
      'fuelCapacityFor',
    );
  });
});

describe('CP12-011 the 500 km service arm is live in standard', () => {
  test('50 tilled hours mark the plow due at 500 km', () => {
    const plow = owned(baseState(), PLOW);
    const tracked = accumulateMachineOdometerKm(plow, 50);
    expect(machineOdometerKm(tracked)).toBe(500);
    expect(machineServiceOverdue(tracked)).toBe(true);
  });

  test('a fresh plow reports both clocks and no false alert', () => {
    const plow = owned(baseState(), PLOW);
    expect(machineOdometerKm(plow)).toBeNull();
    expect(machineServiceOverdue(plow)).toBe(false);
  });
});

describe('CP12-012 forced work keeps the x1.5 wear multiplier', () => {
  test('a forced frozen pass multiplies the weather wear', () => {
    const base = weatherWearMultiplier({ freezing: true, temperatureC: -5 });
    const forced = weatherWearMultiplier({
      freezing: true,
      temperatureC: -5,
      trafficOverride: true,
    });
    expect(forced).toBeCloseTo(base * 1.5, 6);
  });

  test('the machinery tick reads the top-level override too', () => {
    expect(source('engine/machinery-system.ts')).toContain(
      'operatingOrder?.trafficOverride === true',
    );
  });
});

describe('CP12-013 lay-up protection survives the year boundary', () => {
  test('laying up stamps a through-year and requests no second charge', () => {
    const state = baseState();
    const plowId = owned(state, PLOW).machineId;
    const tool = findTool('lay_up_machine');
    if (tool === undefined) throw new Error('lay_up_machine missing');
    const result = tool.invoke(state, { machineId: plowId }, { catalog });
    expect(result.code).toBe('OK');
    const laid = owned(result.state, PLOW);
    expect(laid.layUpThroughYearIndex).toBe(state.clock.yearIndex + 1);
    expect(laid.layUpRequested).toBe(false);
  });

  test('a second lay-up in the same year is rejected', () => {
    const state = baseState();
    const plowId = owned(state, PLOW).machineId;
    const tool = findTool('lay_up_machine');
    if (tool === undefined) throw new Error('lay_up_machine missing');
    const laid = tool.invoke(state, { machineId: plowId }, { catalog });
    const again = tool.invoke(laid.state, { machineId: plowId }, { catalog });
    expect(again.code).toBe('ALREADY_LAID_UP');
    expect(again.state).toBe(laid.state);
  });
});

describe('CP12-014 cold-soak is a non-fuel seam for the plow', () => {
  test('status reports no cold-start risk for a tankless plow', () => {
    const state = baseState();
    const tool = findTool('get_machinery_status');
    if (tool === undefined) throw new Error('get_machinery_status missing');
    const result = tool.invoke(state, {}, { catalog });
    expect(result.code).toBe('OK');
    const machines = dataOf(result)['machines'] as Record<string, unknown>[];
    const plow = machines.find((item) => item['equipmentId'] === PLOW);
    expect(plow).toBeDefined();
    expect(plow?.['coldStartRiskPct']).toBe(0);
    expect(plow?.['coldExposureApplicable']).toBe(true);
  });

  test('the cold-exposure pass consumes the non-fuel seam', () => {
    const text = source('engine/machinery-system.ts');
    expect(text).toContain('winterExposureEligible !== true');
    expect(text).toContain('layUpProtectionActive');
  });
});

describe('CP12-015 lease_machine exposes its advertised factory options', () => {
  test('the fallback schema admits all three option aliases', () => {
    const keys = fallbackArgKeysFor('lease_machine');
    expect(keys).toContain('options');
    expect(keys).toContain('optionIds');
    expect(keys).toContain('option_ids');
  });

  test('an unknown option id is rejected before cash moves', async () => {
    const session = createSession(await createRun({ seed: 'cp12-options' }));
    const cash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'lease_machine', {
      equipmentId: PLOW,
      options: ['not_a_real_option'],
    });
    expect(['VALIDATION_ERROR', 'IMPLEMENT_INCOMPATIBLE']).toContain(
      result.code,
    );
    expect(session.run.state.finance.cashCents).toBe(cash);
  });
});

describe('CH12-001 implement calibration fuel uplift reaches the tractor tank', () => {
  test('an overdue cultivator_depth stamp raises the tank draw by the shared 3 percent', () => {
    const state = baseState();
    const tractor = owned(state, TRACTOR_150);
    const plow = owned(state, PLOW);
    const base = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 10 },
    };
    const order = tillOrder(base, {
      machineId: tractor.machineId,
      operatorId: 'W-owner',
      status: 'active',
      lastProgressTick: base.clock.ticks,
      lastProgressHours: 10,
      configuredAttachmentId: PLOW,
    });
    const ordinal = dayOrdinal(base.clock.yearIndex, base.clock.day);
    const withStamp = (stamp: number): State => ({
      ...base,
      machinery: {
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === plow.machineId
            ? { ...machine, calibrationDays: { cultivator_depth: stamp } }
            : machine,
        ),
      },
      workOrders: [order],
    });
    const freshNext = createMachinerySystem().run(withStamp(ordinal), {
      completedClock: base.clock,
      seed: 'ch12-001',
    }) as State;
    const overdueNext = createMachinerySystem().run(withStamp(0), {
      completedClock: base.clock,
      seed: 'ch12-001',
    }) as State;
    const before = tractor.fuelTankL ?? 0;
    const freshDrop = before - (owned(freshNext, TRACTOR_150).fuelTankL ?? 0);
    const overdueDrop =
      before - (owned(overdueNext, TRACTOR_150).fuelTankL ?? 0);
    expect(freshDrop).toBeGreaterThan(0);
    // The overdue stamp adds the published 3% calibration uplift on top of
    // the shared terrain uplift already included in the calibrated baseline.
    expect(overdueDrop / freshDrop).toBeGreaterThan(1.025);
    expect(overdueDrop / freshDrop).toBeLessThan(1.035);
  });
});

describe('CH12-002 the status projection publishes a derived acres-per-hour', () => {
  test('the chisel row matches the capacity plan and explicit rates stay unchanged', () => {
    const state = baseState();
    const tool = findTool('get_machinery_status');
    if (tool === undefined) throw new Error('get_machinery_status missing');
    const status = tool.invoke(state, {}, { catalog });
    const rows = dataOf(status)['equipmentCatalog'] as Record<
      string,
      unknown
    >[];
    const chisel = rows.find((row) => row['equipmentId'] === PLOW);
    const planter = rows.find((row) => row['equipmentId'] === 'planter_16row');
    expect(chisel?.['acresPerHour']).toBeCloseTo(areaRateAcHFor(3.7, 8), 10);
    expect(planter?.['acresPerHour']).toBe(9);
    const created = createOperationWorkOrder(
      state,
      'till',
      {
        fieldId: firstField(state).id,
        machineId: owned(state, TRACTOR_150).machineId,
        attachmentId: PLOW,
      },
      undefined,
      catalog,
    );
    expect(created.code).toBe('OK');
    expect(chisel?.['acresPerHour']).toBeCloseTo(
      dataOf(created)['areaRateAcH'] as number,
      10,
    );
  });
});

describe('CH12-003 the catalog implement weight is a compaction floor', () => {
  test('a zero configure weight cannot exempt the chisel from wet compaction', () => {
    const state = baseState();
    const plow = owned(state, PLOW);
    const order = tillOrder(state, { configuredAttachmentId: PLOW });
    const catalogOnly = machinePhysicsForOrder(state, order);
    expect(catalogOnly.implementWeightKg).toBe(2200);
    const zeroed = machinePhysicsForOrder(
      {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === plow.machineId
              ? { ...machine, configure: { implementWeightKg: 0 } }
              : machine,
          ),
        },
      },
      order,
    );
    expect(zeroed.implementWeightKg).toBe(2200);
    const heavy = machinePhysicsForOrder(
      {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === plow.machineId
              ? { ...machine, configure: { implementWeightKg: 4000 } }
              : machine,
          ),
        },
      },
      order,
    );
    expect(heavy.implementWeightKg).toBe(4000);
    expect(
      compactionUplift({ implementWeightKg: 2200, saturation: 0.5 }),
    ).toBeGreaterThan(
      compactionUplift({ implementWeightKg: 0, saturation: 0.5 }),
    );
  });
});

describe('CH12-004 the engine buyMachine refuses a second owned implement', () => {
  test('a duplicate id throws and a fresh equipment id still purchases', () => {
    const state = baseState();
    const plow = owned(state, PLOW);
    expect(duplicateEquipmentAcquisition(state, PLOW)).toBe(true);
    expect(() =>
      buyMachine(state, { ...plow, machineId: 'M-DUP' }, 1000, {
        cashAlreadyPosted: true,
      }),
    ).toThrow('duplicate equipment');
    const bought = buyMachine(
      state,
      { ...plow, machineId: 'M-NEW', equipmentId: 'subsoiler' },
      1000,
      { cashAlreadyPosted: true },
    );
    expect(bought.machinery.machines).toHaveLength(
      state.machinery.machines.length + 1,
    );
  });
});

describe('CH12-005 and CH12-006 till completion is idempotent and records history', () => {
  test('a replayed till completion does not re-apply and appends one history row', () => {
    const state = withWorkableField(baseState());
    const order = tillOrder(state, {
      configuredAttachmentId: PLOW,
      effectData: { kind: 'till_soil', depthCm: 18, passes: 2 },
    });
    const once = applyFieldOperationCompletion(state, order, state.clock);
    const twice = applyFieldOperationCompletion(once, order, state.clock);
    const first = once.fields[0];
    const second = twice.fields[0];
    expect(second?.residueKgHa).toBe(first?.residueKgHa);
    expect(second?.compaction).toBe(first?.compaction);
    expect(second?.tillageHistory).toHaveLength(1);
    expect(second?.tillageHistory?.[0]).toMatchObject({
      orderId: order.id,
      depthCm: 18,
      passes: 2,
    });
    expect(second?.tillageHistory?.[0]?.seedbedQuality).toBeGreaterThan(0);
  });

  test('a second distinct till order still applies another pass', () => {
    const state = withWorkableField(baseState());
    const first = tillOrder(state, {
      configuredAttachmentId: PLOW,
      effectData: { kind: 'till_soil', depthCm: 18, passes: 2 },
    });
    const once = applyFieldOperationCompletion(state, first, state.clock);
    const secondOrder = { ...first, id: 'WO-CP12-SECOND' };
    const twice = applyFieldOperationCompletion(once, secondOrder, state.clock);
    expect(twice.fields[0]?.tillageHistory).toHaveLength(2);
    expect(twice.fields[0]?.residueKgHa ?? 0).toBeLessThan(
      once.fields[0]?.residueKgHa ?? 0,
    );
  });
});

describe('CH12-007 the chisel publishes an implement-specific working speed', () => {
  test('the catalog speed drives the capacity plan and null speeds keep the 6 kph fallback', () => {
    const state = baseState();
    const chisel = catalog.equipment.machines.find((row) => row.id === PLOW);
    expect(chisel?.working_speed_kph).toBe(8);
    const created = createOperationWorkOrder(
      state,
      'till',
      {
        fieldId: firstField(state).id,
        machineId: owned(state, TRACTOR_150).machineId,
        attachmentId: PLOW,
      },
      undefined,
      catalog,
    );
    expect(dataOf(created)['areaRateAcH']).toBeCloseTo(
      areaRateAcHFor(3.7, 8),
      10,
    );
    const cultivator = catalog.equipment.machines.find(
      (row) => row.id === 'field_cultivator_15ft',
    );
    expect(cultivator?.working_speed_kph ?? null).toBeNull();
    expect(areaRateAcHFor(4.6, 6)).toBeCloseTo(5.4561, 3);
  });
});

describe('CP12-016 the calibration wiring annotation is accurate', () => {
  test('the header names live consumers and keeps the report-only helpers', () => {
    const text = source('engine/calibration.ts');
    expect(text).toContain('consumed live by engine/machinery-system.ts');
    expect(CALIBRATION_KINDS).toContain('tyres');
    expect(machineWorkRateFactor(90)).toBe(1);
    expect(machineWorkRateFactor(60)).toBeLessThan(1);
  });
});
