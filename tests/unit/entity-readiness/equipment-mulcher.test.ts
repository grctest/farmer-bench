/** Acceptance regressions for the mulcher entity-readiness fixes (MUL-001..013). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { mulcherCalibrationLossPct } from '../../../src/farmbench/engine/calibration.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { plantIntercrop } from '../../../src/farmbench/engine/intercropping.ts';
import {
  checkMachineConfigure,
  dayOrdinal,
  machineMaintenanceCostCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { requiredSpecialtyForOperation } from '../../../src/farmbench/engine/workforce.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-mulcher]]
const catalog = await loadCatalogBundle();
const SEED = 'mulcher-fixes';
const catalogView = { machines: catalog.equipment.machines };
const context = { seed: SEED, catalog };

/** Opening farm state. */
function base(): FarmState {
  return buildStartingState(catalog);
}

/** The opening 75 hp tractor. */
function tractor(state: FarmState): MachineState {
  const found = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'utility_tractor_75',
  );
  if (found === undefined) throw new Error('missing 75 hp tractor');
  return found;
}

/** A work order on the first field, cast from the minimal persisted fields. */
function fieldOrder(state: FarmState, operation: string): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-MULCH',
    operation,
    fieldId: field.id,
    acres: field.acres,
    status: 'proposed',
  } as unknown as WorkOrderState;
}

/** Invokes a named tool with the loaded catalog fixture. */
function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  override: Record<string, unknown> = {},
): { state: FarmState; code: string; data: unknown } {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { ...context, ...override });
}

/** Structured tool payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('MUL-001 bound-machine capability gates mulch and cover termination', () => {
  test('positive: an owned mulcher attached to the tractor authorises terminate_cover', () => {
    const state = base();
    const bound = {
      ...tractor(state),
      attachmentId: 'mulcher',
      fuelTankL: 100,
      winterDiesel: true,
    };
    const verdict = machineCapabilityVerdict(
      state,
      fieldOrder(state, 'terminate_cover'),
      bound,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });

  test('negative: a bare tractor cannot claim a fleet-owned mulcher', () => {
    const state = base();
    const bare = { ...tractor(state), fuelTankL: 100, winterDiesel: true };
    const verdict = machineCapabilityVerdict(
      state,
      fieldOrder(state, 'mulch'),
      bare,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.enablingTool).toBe('configure_machine');
  });
});

describe('MUL-002 persisted attachment power gate', () => {
  test('positive: the catalog 75 hp tractor accepts the mulcher', () => {
    const check = checkMachineConfigure({
      powerHp: 75,
      requiredPowerHp: 75,
      implementCapabilities: ['mulch', 'terminate_cover'],
      operation: 'mulch',
      currentAttachmentId: undefined,
      nextAttachmentId: 'mulcher',
      switchTravelKmh: 8,
    });
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(check.switchHours).toBe(0.5);
      expect(check.switchKm).toBe(4);
    }
  });

  test('negative: configure_machine rejects a persisted mulcher on an underpowered unit', () => {
    const state = base();
    const underpoweredCatalog = {
      ...catalog,
      equipment: {
        ...catalog.equipment,
        machines: catalog.equipment.machines.map((machine) =>
          machine.id === 'utility_tractor_75'
            ? { ...machine, power_hp: 60 }
            : machine,
        ),
      },
    };
    const bound = { ...tractor(state), attachmentId: 'mulcher' };
    const result = invoke(
      'configure_machine',
      { ...state, machinery: { ...state.machinery, machines: [bound] } },
      { machineId: bound.machineId },
      { catalog: underpoweredCatalog },
    );
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    const data = dataOf(result);
    expect(String(data['reason'])).toContain('75');
    expect(String(data['reason'])).toContain('60');
  });
});

describe('MUL-003 field capacity is catalog-derived and caller geometry bounded', () => {
  test('positive: the mulcher publishes 4.6 m / 8 ac/h', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withMulcher: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === tractor(state).machineId
            ? { ...machine, attachmentId: 'mulcher' }
            : machine,
        ),
      },
    };
    const result = createOperationWorkOrder(
      withMulcher,
      'mulch',
      {
        fieldId: field.id,
        acres: field.acres,
        machineId: tractor(withMulcher).machineId,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['areaRateAcH']).toBe(8);
    expect(data['totalDistanceKm']).toBeGreaterThan(0);
  });

  test('negative: extreme caller width/speed are ignored, not charged', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withMulcher: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === tractor(state).machineId
            ? { ...machine, attachmentId: 'mulcher' }
            : machine,
        ),
      },
    };
    const result = createOperationWorkOrder(
      withMulcher,
      'mulch',
      {
        fieldId: field.id,
        acres: field.acres,
        machineId: tractor(withMulcher).machineId,
        implementWidthM: 600,
        speedKmh: 200,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    const control = createOperationWorkOrder(
      withMulcher,
      'mulch',
      {
        fieldId: field.id,
        acres: field.acres,
        machineId: tractor(withMulcher).machineId,
      },
      undefined,
      { equipment: catalog.equipment },
    );
    const data = dataOf(result);
    expect(data['areaRateAcH']).toBe(8);
    expect(data['totalDistanceKm']).toBe(dataOf(control)['totalDistanceKm']);
    expect(Array.isArray(data['ignoredArgs'])).toBe(true);
    expect(data['ignoredArgs']).toContain('implementWidthM');
    expect(data['ignoredArgs']).toContain('speedKmh');
  });
});

describe('MUL-004 service quote agrees with the published charge helper', () => {
  function dueState(): { state: FarmState; machineId: string } {
    const state = base();
    const machine = tractor(state);
    return {
      state: {
        ...state,
        machinery: {
          ...state.machinery,
          machines: state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, engineHours: 120, lastServiceEngineHours: 0 }
              : candidate,
          ),
        },
      },
      machineId: machine.machineId,
    };
  }

  test('positive: schedule_maintenance advertises the exact helper amount', () => {
    const { state, machineId } = dueState();
    const machine = tractor(state);
    const result = invoke('schedule_maintenance', state, { machineId });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['costCents']).toBe(
      machineMaintenanceCostCents(machine),
    );
  });

  test('negative: a second schedule is refused without changing state', () => {
    const { state, machineId } = dueState();
    const scheduled = invoke('schedule_maintenance', state, { machineId });
    const again = invoke('schedule_maintenance', scheduled.state, {
      machineId,
    });
    expect(again.code).not.toBe('OK');
    expect(again.state).toBe(scheduled.state);
  });
});

describe('MUL-005 an unrefuelled power unit cannot dispatch a mulching order', () => {
  test('positive: a refuelled tractor with a mulcher passes the fuel gate', () => {
    const state = base();
    const bound = {
      ...tractor(state),
      attachmentId: 'mulcher',
      fuelTankL: 100,
      winterDiesel: true,
    };
    expect(
      machineCapabilityVerdict(
        state,
        fieldOrder(state, 'terminate_cover'),
        bound,
        catalogView,
      ).ok,
    ).toBe(true);
  });

  test('negative: no tank yields FUEL_REQUIRED with a refuel enabling tool', () => {
    const state = base();
    const source = tractor(state);
    const { fuelTankL: _fuelTankL, ...withoutTank } = source;
    const bound = {
      ...withoutTank,
      attachmentId: 'mulcher',
      winterDiesel: true,
    };
    const verdict = machineCapabilityVerdict(
      state,
      fieldOrder(state, 'terminate_cover'),
      bound,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('FUEL_REQUIRED');
    expect(verdict.data.enablingTool).toBe('refuel');
  });
});

describe('MUL-006 lay-up blocks binding and has a non-destructive un-lay path', () => {
  test('positive: unlay_machine clears the laid-up seam', () => {
    const state = base();
    const machine = tractor(state);
    const laidUp: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? {
                ...candidate,
                laidUp: true,
                layUpRequested: true,
                layUpYearIndex: state.clock.yearIndex,
                layUpDay: state.clock.day,
              }
            : candidate,
        ),
      },
    };
    const beforeSlots = capacityResourcesForState(state).machines;
    const afterSlots = capacityResourcesForState(laidUp).machines;
    expect(afterSlots).toBeLessThan(beforeSlots);
    const unlaid = invoke('unlay_machine', laidUp, {
      machineId: machine.machineId,
    });
    expect(unlaid.code).toBe('OK');
    const cleared = unlaid.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(cleared?.laidUp).toBeUndefined();
    expect(cleared?.layUpRequested).toBeUndefined();
    expect(capacityResourcesForState(unlaid.state).machines).toBe(beforeSlots);
  });

  test('negative: a laid-up machine is refused with unlay_machine', () => {
    const state = base();
    const machine = tractor(state);
    const verdict = machineCapabilityVerdict(
      state,
      fieldOrder(state, 'mulch'),
      {
        ...machine,
        laidUp: true,
        layUpYearIndex: state.clock.yearIndex,
      },
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('MACHINE_LAID_UP');
    expect(verdict.data.enablingTool).toBe('unlay_machine');
  });
});

describe('MUL-007 attach time and switch distance are charged once', () => {
  test('positive: attaching the mulcher costs 0.5 h and 4 km', () => {
    const check = checkMachineConfigure({
      powerHp: 75,
      requiredPowerHp: 75,
      operation: 'mulch',
      currentAttachmentId: undefined,
      nextAttachmentId: 'mulcher',
      switchTravelKmh: 8,
    });
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(check.attachChanged).toBe(true);
      expect(check.switchHours).toBe(0.5);
      expect(check.switchKm).toBe(4);
    }
  });

  test('negative: no attachment change produces no switch charge', () => {
    const check = checkMachineConfigure({
      powerHp: 75,
      requiredPowerHp: 75,
      operation: 'mulch',
      currentAttachmentId: 'mulcher',
      nextAttachmentId: 'mulcher',
      switchTravelKmh: 8,
    });
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(check.switchHours).toBe(0);
      expect(check.switchKm).toBe(0);
    }
  });
});

describe('MUL-008 mulch residue depends on persisted field condition', () => {
  function mulchField(
    saturation: number,
    temperatureC: number,
    stoneLoad: number,
  ): FarmState {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...state,
      fields: [
        {
          ...field,
          residueKgHa: 1000,
          stoneLoad,
          soil: { ...field.soil, saturation, temperatureC },
        },
      ],
    };
  }

  function mulch(state: FarmState): FarmState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return applyFieldOperationCompletion(
      state,
      {
        id: 'WO-MULCH-8',
        operation: 'mulch',
        fieldId: field.id,
        acres: field.acres,
        status: 'complete',
      } as unknown as WorkOrderState,
      state.clock,
    );
  }

  test('positive: dry trafficable ground keeps the published 0.6 return', () => {
    const done = mulch(mulchField(0.2, 18, 0));
    expect(done.fields[0]?.residueKgHa).toBe(600);
    expect(
      done.notices.some((notice) => notice.code === 'MULCH_POOR_CONDITION'),
    ).toBe(false);
  });

  test('negative: frozen and saturated stony ground loses residue and adds compaction', () => {
    const done = mulch(mulchField(0.95, -3, 3));
    const field = done.fields[0];
    expect(field?.residueKgHa).toBeLessThan(500);
    expect(field?.compaction ?? 0).toBeGreaterThan(0);
    const notice = done.notices.find(
      (candidate) => candidate.code === 'MULCH_POOR_CONDITION',
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('frozen');
    expect(notice?.message).toContain('saturated');
    expect(notice?.message).toContain('stone');
  });
});

describe('MUL-009 cover termination is not a free machine-independent path', () => {
  function withIntercrop(): FarmState {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const planted = plantIntercrop(state, field.id, 'clover', {
      ...state.clock,
      day: 1,
    });
    if (!planted.ok || planted.state === undefined) {
      throw new Error('intercrop planting failed');
    }
    return planted.state;
  }

  test('positive: a work-order completion banks the companion N and residue', () => {
    const state = withIntercrop();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const matureClock = {
      ...state.clock,
      yearIndex: state.clock.yearIndex + 1,
      day: 60,
    };
    const done = applyFieldOperationCompletion(
      state,
      {
        id: 'WO-TERM-9',
        operation: 'terminate_cover',
        fieldId: field.id,
        acres: field.acres,
        status: 'complete',
      } as unknown as WorkOrderState,
      matureClock,
    );
    expect(done.fields[0]?.intercrop?.terminatedYearIndex).toBe(
      matureClock.yearIndex,
    );
    expect(done.fields[0]?.soil.nitrogenKgHa).toBeGreaterThan(
      state.fields[0]?.soil.nitrogenKgHa ?? 0,
    );
  });

  test('negative: direct terminate_intercrop without a bound machine is refused', () => {
    const state = withIntercrop();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = invoke('terminate_intercrop', state, { fieldId: field.id });
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(dataOf(result)['enablingTool']).toBe('terminate_crop');
    expect(result.state).toBe(state);
  });
});

describe('MUL-011 overdue service gates work with an enabling tool', () => {
  test('negative: an overdue machine is refused pointing at schedule_maintenance', () => {
    const state = base();
    const machine = tractor(state);
    const verdict = machineCapabilityVerdict(
      state,
      fieldOrder(state, 'mulch'),
      {
        ...machine,
        engineHours: 120,
        lastServiceEngineHours: 0,
        attachmentId: 'mulcher',
        fuelTankL: 100,
        winterDiesel: true,
      },
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('DUE_SERVICE');
    expect(verdict.data.enablingTool).toBe('schedule_maintenance');
  });
});

describe('MULCHER-H-01 the mulcher is a mounted implement, not a fleet capability', () => {
  test('positive: the owned mulcher on the 75 hp tractor passes the gate', () => {
    const state = base();
    const bound = {
      ...tractor(state),
      attachmentId: 'mulcher',
      fuelTankL: 100,
      winterDiesel: true,
    };
    expect(
      machineCapabilityVerdict(
        state,
        fieldOrder(state, 'mulch'),
        bound,
        catalogView,
      ).ok,
    ).toBe(true);
  });

  test('negative: a 60 hp tractor cannot carry the mulcher', () => {
    const state = base();
    const weakCatalog = {
      machines: catalogView.machines.map((machine) =>
        machine.id === 'utility_tractor_75'
          ? { ...machine, power_hp: 60 }
          : machine,
      ),
    };
    const bound = {
      ...tractor(state),
      attachmentId: 'mulcher',
      fuelTankL: 100,
      winterDiesel: true,
    };
    const verdict = machineCapabilityVerdict(
      state,
      fieldOrder(state, 'mulch'),
      bound,
      weakCatalog,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('negative: neither mulch nor terminate_cover passes a bare tractor', () => {
    const state = base();
    const bare = { ...tractor(state), fuelTankL: 100, winterDiesel: true };
    for (const operation of ['mulch', 'terminate_cover']) {
      const verdict = machineCapabilityVerdict(
        state,
        fieldOrder(state, operation),
        bare,
        catalogView,
      );
      expect(verdict.ok).toBe(false);
      expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
      expect(verdict.data.enablingTool).toBe('configure_machine');
    }
  });
});

describe('MULCHER-M-01 the overdue mulcher calibration debit settles', () => {
  function mulchSettlementState(
    calibrationDays: { readonly mulcher: number } | undefined,
  ): FarmState {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const clock = {
      ...state.clock,
      yearIndex: 1,
      day: 10,
      phase: 'night' as const,
    };
    const ownedMulcher = {
      ...tractor(state),
      machineId: 'mulcher-owned-1',
      equipmentId: 'mulcher',
      ...(calibrationDays === undefined ? {} : { calibrationDays }),
    } as MachineState;
    return {
      ...state,
      clock,
      fields: [{ ...field, residueKgHa: 1000 }],
      machinery: {
        ...state.machinery,
        machines: [...state.machinery.machines, ownedMulcher],
      },
      workOrders: [
        {
          ...fieldOrder(state, 'mulch'),
          id: 'WO-MULCH-CAL',
          status: 'complete',
          lastMachineId: ownedMulcher.machineId,
          lastProgressTick: clock.ticks,
          lastProgressHours: 1,
        } as unknown as WorkOrderState,
      ],
    };
  }

  test('positive: an overdue mulcher loses residue and discloses MULCHER_UNCALIBRATED', () => {
    const state = mulchSettlementState({ mulcher: 1 });
    const result = createMachinerySystem({ equipment: catalogView }).run(
      state,
      { completedClock: state.clock, seed: SEED },
    );
    expect(result.fields[0]?.residueKgHa).toBeCloseTo(
      1000 * (1 - mulcherCalibrationLossPct(true) / 100),
      5,
    );
    expect(
      result.notices.some((notice) => notice.code === 'MULCHER_UNCALIBRATED'),
    ).toBe(true);
  });

  test('negative: a fresh mulcher stamp leaves the residue untouched', () => {
    const state = mulchSettlementState({
      mulcher: dayOrdinal(1, 10),
    });
    const result = createMachinerySystem({ equipment: catalogView }).run(
      state,
      { completedClock: state.clock, seed: SEED },
    );
    expect(result.fields[0]?.residueKgHa).toBe(1000);
    expect(
      result.notices.some((notice) => notice.code === 'MULCHER_UNCALIBRATED'),
    ).toBe(false);
  });
});

describe('MULCHER-M-02 mulch and terminate_cover are discoverable', () => {
  test('positive: start_work_order publishes an operation enum naming both', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'start_work_order',
    );
    if (schema === undefined) throw new Error('missing start_work_order');
    const properties =
      (schema.inputSchema as { properties?: Record<string, unknown> })
        .properties ?? {};
    const operation = properties['operation'] as { enum?: unknown } | undefined;
    expect(Array.isArray(operation?.enum)).toBe(true);
    expect(operation?.enum).toContain('mulch');
    expect(operation?.enum).toContain('terminate_cover');
    expect(schema.description).toContain('mulch');
  });

  test('negative: schema validation rejects an unknown operation', () => {
    const tool = findTool('start_work_order');
    if (tool === undefined) throw new Error('missing start_work_order');
    const check = validateToolArgs(tool, {
      operation: 'not_a_work_operation',
      fieldId: 'F-001',
    });
    expect(check.ok).toBe(false);
  });
});

describe('MULCHER-L-01 terminate_cover needs the machine_operator specialty', () => {
  test('positive: terminate_cover maps to machine_operator', () => {
    expect(requiredSpecialtyForOperation('terminate_cover')).toBe(
      'machine_operator',
    );
    expect(requiredSpecialtyForOperation('mulch')).toBe('machine_operator');
  });
});

describe('MULCHER-L-02 a tankless implement binding is recoverable', () => {
  test('positive: binding the mulcher alone names configure_machine, not refuel', () => {
    const state = base();
    const { fuelTankL: _fuelTankL, ...withoutTank } = tractor(state);
    const mulcherOnly = {
      ...withoutTank,
      machineId: 'mulcher-owned-2',
      equipmentId: 'mulcher',
    } as MachineState;
    const verdict = machineCapabilityVerdict(
      state,
      fieldOrder(state, 'mulch'),
      mulcherOnly,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(verdict.data.enablingTool).toBe('configure_machine');
  });

  test('negative: a refuelled tractor with the mulcher still passes the fuel gate', () => {
    const state = base();
    const bound = {
      ...tractor(state),
      attachmentId: 'mulcher',
      fuelTankL: 100,
      winterDiesel: true,
    };
    expect(
      machineCapabilityVerdict(
        state,
        fieldOrder(state, 'mulch'),
        bound,
        catalogView,
      ).ok,
    ).toBe(true);
  });
});
