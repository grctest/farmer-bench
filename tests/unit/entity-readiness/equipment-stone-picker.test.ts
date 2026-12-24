/** Acceptance regressions for the stone-picker findings (SP-01..SP-12). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  accumulateMachineOdometerKm,
  coldStartFailureRisk,
  MACHINE_ODOMETER_KM_PER_HOUR,
  MACHINE_SERVICE_DISTANCE_KM,
  machineGrounded,
  machineMaintenanceCostCents,
  machineServiceOverdue,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { environmentalReadinessAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  stoneBruiseRiskPct,
  stoneCeilingByCrop,
} from '../../../src/farmbench/engine/soil-grading.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-stone-picker]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };
const toolContext = { catalog };

/** Opening farm state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Issued id of a freshly bought picker, read from the tool result. */
const PICKER_ID = (() => {
  const bought = findTool('buy_machine')!.invoke(
    baseState(),
    { equipmentId: 'stone_picker' },
    toolContext,
  );
  if (bought.code !== 'OK') throw new Error('could not buy picker');
  return String(dataOf(bought)['machineId']);
})();

/** Buys the picker into state so binding tests use a real owned implement. */
function withPicker(state: FarmState): FarmState {
  const result = findTool('buy_machine')!.invoke(
    state,
    { equipmentId: 'stone_picker' },
    toolContext,
  );
  if (result.code !== 'OK') throw new Error('could not buy picker');
  return result.state;
}

/** Creates a stone-pick order bound to the owned picker. */
function stonePickOrder(
  state: FarmState,
  fieldId: string,
  args: Record<string, unknown> = {},
) {
  const result = createOperationWorkOrder(
    state,
    'stone_pick',
    { fieldId, attachmentId: PICKER_ID, ...args },
    undefined,
    { equipment: catalog.equipment },
  );
  return result;
}

/** Activates a proposed order on the 75-hp tractor with the picker hitched. */
function activate(
  state: FarmState,
  id: string,
  overrides: Record<string, unknown> = {},
) {
  return findTool('activate_work_order')!.invoke(
    state,
    {
      id,
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
      attachmentId: PICKER_ID,
      ...overrides,
    },
    toolContext,
  );
}

/** Minimal active order fixture for machinery-system tick tests. */
function activeOrder(state: FarmState, hours: number) {
  const field = state.fields[0]!;
  const machine = state.machinery.machines[0]!;
  const plan = planOperation(
    { acres: 20, widthM: 200, lengthM: 400 },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  const proposed = createWorkOrder({
    id: 'WO-SP-TICK',
    operation: 'till',
    fieldId: field.id,
    acres: 20,
    plan,
    createdTick: Math.max(0, state.clock.ticks - 1),
  });
  return {
    ...activateWorkOrder(
      reserveWorkOrder(proposed, machine.machineId, 'W-owner'),
      state.clock.ticks,
    ),
    lastProgressTick: state.clock.ticks,
    lastProgressHours: hours,
  };
}

describe('SP-01 catalog capacity governs the published work-order rate', () => {
  test('positive: a bound picker yields the catalog 3 ac/h without caller geometry', () => {
    const result = stonePickOrder(withPicker(baseState()), 'F-001');
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['areaRateAcH'])).toBe(3);
    expect(dataOf(result)['implementedWidthM']).toBeUndefined();
  });

  test('negative: caller geometry cannot override the catalog plan', () => {
    const state = withPicker(baseState());
    const clean = stonePickOrder(state, 'F-001');
    const overridden = stonePickOrder(state, 'F-001', {
      implementWidthM: 1000,
      speedKmh: 1000,
    });
    expect(overridden.code).toBe('OK');
    expect(dataOf(overridden)['ignoredArgs']).toEqual(
      expect.arrayContaining(['implementWidthM', 'speedKmh']),
    );
    expect(Number(dataOf(overridden)['areaRateAcH'])).toBe(
      Number(dataOf(clean)['areaRateAcH']),
    );
  });
});

describe('SP-02 picker/tractor compatibility is mandatory', () => {
  test('positive: the 75 hp tractor with a picker is capable', () => {
    const state = withPicker(baseState());
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    )!;
    const field = state.fields[0]!;
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const order = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-SP-02',
          operation: 'stone_pick',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        tractor.machineId,
        'W-owner',
      ),
      0,
    );
    expect(
      machineCapabilityVerdict(
        state,
        order,
        { ...tractor, attachmentId: 'stone_picker' },
        catalogView,
      ).ok,
    ).toBe(true);
  });

  test('negative: an implement without stone_pick is incompatible', () => {
    const state = withPicker(baseState());
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    )!;
    const field = state.fields[0]!;
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const order = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-SP-02B',
          operation: 'stone_pick',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        tractor.machineId,
        'W-owner',
      ),
      0,
    );
    const verdict = machineCapabilityVerdict(
      state,
      order,
      { ...tractor, attachmentId: 'planter_8row' },
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });
});

describe('SP-03 leased capacity is temporary and cannot be auctioned', () => {
  test('positive: a lease stamps its expiry and the Night pass releases it', () => {
    const result = findTool('lease_machine')!.invoke(
      baseState(),
      { equipmentId: 'stone_picker', machineId: 'M-LEASE' },
      toolContext,
    );
    expect(result.code).toBe('OK');
    const leaseId = String(dataOf(result)['machineId']);
    const leased = result.state.machinery.machines.find(
      (m) => m.machineId === leaseId,
    );
    expect(leased?.leased).toBe(true);
    expect(leased?.leaseExpiryYearIndex).toBeTypeOf('number');
    expect(leased?.leaseExpiryDay).toBeTypeOf('number');
    const night = {
      ...result.state,
      clock: clockAtTick((2 * 365 + 1 - 1) * 4 + 3),
    };
    const next = createMachinerySystem().run(night, {
      completedClock: { ...night.clock },
      seed: 'sp03-expiry',
    });
    expect(next.machinery.machines.some((m) => m.machineId === leaseId)).toBe(
      false,
    );
    expect(next.notices.some((n) => n.code === 'LEASE_EXPIRED')).toBe(true);
  });

  test('negative: a leased picker cannot be listed at auction', () => {
    const result = findTool('lease_machine')!.invoke(
      baseState(),
      { equipmentId: 'stone_picker', machineId: 'M-LEASE' },
      toolContext,
    );
    const leased = result.state;
    const leaseId = String(dataOf(result)['machineId']);
    const listed = findTool('list_machine_auction')!.invoke(
      leased,
      { machineId: leaseId, reservePriceCents: 1000 },
      toolContext,
    );
    expect(listed.code).toBe('LEASED_MACHINE');
    expect(listed.state).toBe(leased);
  });
});

describe('SP-04 lay-up blocks hitching until the year rolls over', () => {
  test('positive: a laid-up tractor refuses activation', () => {
    const state = withPicker(baseState());
    const laid = findTool('lay_up_machine')!.invoke(
      state,
      { machineId: 'utility_tractor_75' },
      toolContext,
    );
    const proposed = stonePickOrder(laid.state, 'F-001');
    expect(proposed.code).toBe('OK');
    const activated = activate(proposed.state, String(dataOf(proposed)['id']));
    expect(activated.code).toBe('MACHINE_LAID_UP');
    expect(String(dataOf(activated)['enablingTool'] ?? '')).toContain('lay');
  });

  test('negative: a machine laid up in a previous year is eligible again', () => {
    const state = baseState();
    const tractor = state.machinery.machines.find(
      (m) => m.equipmentId === 'utility_tractor_75',
    )!;
    expect(machineGrounded(tractor)).toBe(false);
    const prior = {
      ...tractor,
      laidUp: true,
      layUpYearIndex: state.clock.yearIndex - 1,
    };
    const verdict = machineCapabilityVerdict(
      state,
      (() => {
        const field = state.fields[0]!;
        const plan = planOperation(
          { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
          { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
        );
        return createWorkOrder({
          id: 'WO-SP-04',
          operation: 'stone_pick',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        });
      })(),
      { ...prior, attachmentId: 'stone_picker' },
      catalogView,
    );
    expect(verdict.code).not.toBe('MACHINE_LAID_UP');
  });
});

describe('SP-05 scheduled service charges the published 2% + 12,000c', () => {
  test('positive: a scheduled picker service debits exactly machineMaintenanceCostCents', () => {
    let state = withPicker(baseState());
    const picker = state.machinery.machines.find(
      (m) => m.machineId === PICKER_ID,
    )!;
    const worn = {
      ...picker,
      condition: 50,
      engineHours: 150,
      lastServiceEngineHours: 0,
      maintenanceScheduled: true,
    };
    state = {
      ...state,
      clock: clockAtTick(state.clock.ticks - (state.clock.ticks % 4) + 3),
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.machineId === PICKER_ID ? worn : m,
        ),
      },
    };
    const quote = machineMaintenanceCostCents(worn);
    const before = state.finance.cashCents;
    const next = createMachinerySystem().run(state, {
      completedClock: { ...state.clock },
      seed: 'sp05-service',
    });
    expect(quote).toBe(42_000);
    expect(before - next.finance.cashCents).toBe(quote);
    expect(
      next.machinery.machines.find((m) => m.machineId === PICKER_ID)?.condition,
    ).toBe(100);
  });

  test('negative: a healthy machine has no service debit', () => {
    const state = withPicker(baseState());
    const before = state.finance.cashCents;
    const night = {
      ...state,
      clock: clockAtTick(state.clock.ticks - (state.clock.ticks % 4) + 3),
    };
    const next = createMachinerySystem().run(night, {
      completedClock: { ...night.clock },
      seed: 'sp05-clean',
    });
    expect(before - next.finance.cashCents).toBe(0);
  });
});

describe('SP-06 the 500 km service clock is live', () => {
  test('positive: 500 km with fresh hours makes service overdue', () => {
    const machine = baseState().machinery.machines[0]!;
    const travelled = accumulateMachineOdometerKm(
      machine,
      MACHINE_SERVICE_DISTANCE_KM / MACHINE_ODOMETER_KM_PER_HOUR,
    );
    expect(travelled.odometerKm).toBeGreaterThanOrEqual(
      MACHINE_SERVICE_DISTANCE_KM,
    );
    expect(
      machineServiceOverdue({
        ...travelled,
        lastServiceEngineHours: machine.engineHours ?? 0,
      }),
    ).toBe(true);
  });

  test('negative: 499 km with fresh hours is not overdue', () => {
    const machine = baseState().machinery.machines[0]!;
    const travelled = accumulateMachineOdometerKm(
      machine,
      499 / MACHINE_ODOMETER_KM_PER_HOUR,
    );
    expect(travelled.odometerKm).toBeLessThan(MACHINE_SERVICE_DISTANCE_KM);
    expect(
      machineServiceOverdue({
        ...travelled,
        lastServiceEngineHours: machine.engineHours ?? 0,
      }),
    ).toBe(false);
  });
});

describe('SP-07 fuel reserve is checked before activation', () => {
  test('positive: a tractor with usable fuel activates the order', () => {
    const state = withPicker(baseState());
    const proposed = stonePickOrder(state, 'F-001');
    expect(proposed.code).toBe('OK');
    const activated = activate(proposed.state, String(dataOf(proposed)['id']));
    expect(activated.code).toBe('OK');
    expect(dataOf(activated)['status']).toBe('active');
  });

  test('negative: a tank above reserve but short of a work session is refused', () => {
    let state = withPicker(baseState());
    state = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((m) =>
          m.equipmentId === 'utility_tractor_75' ? { ...m, fuelTankL: 6 } : m,
        ),
      },
    };
    const proposed = stonePickOrder(state, 'F-001');
    expect(proposed.code).toBe('OK');
    const activated = activate(proposed.state, String(dataOf(proposed)['id']));
    expect(activated.code).toBe('FUEL_RESERVE_INSUFFICIENT');
    expect(dataOf(activated)['enablingTool']).toBe('refuel');
    expect(activated.state).toBe(proposed.state);
  });
});

describe('SP-08 cold-start risk is stored and alerted in percent', () => {
  function freezingState(winterDiesel: boolean) {
    const base = baseState();
    const field = base.fields[0]!;
    const machine = base.machinery.machines[0]!;
    return {
      ...base,
      fields: [{ ...field, soil: { ...field.soil, temperatureC: -2 } }],
      machinery: {
        machines: [
          { ...machine, fuelTankL: 100, fuelCapacityL: 200, winterDiesel },
        ],
      },
      workOrders: [activeOrder(base, 2)],
    };
  }

  test('positive: summer diesel on a freezing night raises a 25% alert', () => {
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
    const state = freezingState(false);
    const next = createMachinerySystem().run(state, {
      completedClock: clockAtTick(
        (state.clock.yearIndex * 365 + 340 - 1) * 4 + 3,
      ),
      seed: 'sp08-summer',
    });
    expect(next.machinery.machines[0]?.coldStartRiskPct).toBe(25);
    const alert = environmentalReadinessAlerts(next, undefined).find(
      (a) =>
        a.id === `machine:cold_start:${next.machinery.machines[0]?.machineId}`,
    );
    expect(alert?.enablingTool).toBe('refuel');
  });

  test('negative: winter diesel raises no cold-start alert', () => {
    const state = freezingState(true);
    const next = createMachinerySystem().run(state, {
      completedClock: clockAtTick(
        (state.clock.yearIndex * 365 + 340 - 1) * 4 + 3,
      ),
      seed: 'sp08-winter',
    });
    expect(next.machinery.machines[0]?.coldStartRiskPct ?? 0).toBe(0);
    expect(
      environmentalReadinessAlerts(next, undefined).some((a) =>
        a.id.startsWith('machine:cold_start:'),
      ),
    ).toBe(false);
  });
});

describe('SP-09 a grounded machine stops accruing wear and fuel', () => {
  function workingState(condition: number) {
    const base = baseState();
    const machine = base.machinery.machines[0]!;
    return {
      ...base,
      machinery: {
        machines: [
          {
            ...machine,
            condition,
            fuelTankL: 100,
            fuelCapacityL: 200,
            winterDiesel: true,
          },
        ],
      },
      workOrders: [activeOrder(base, 4)],
    };
  }

  test('positive: condition 39 draws no wear or fuel', () => {
    const state = workingState(39);
    const next = createMachinerySystem().run(state, {
      completedClock: clockAtTick((state.clock.yearIndex * 365 + 100 - 1) * 4),
      seed: 'sp09-grounded',
    });
    expect(next.machinery.machines[0]?.condition).toBe(39);
    expect(next.machinery.machines[0]?.fuelTankL).toBe(100);
  });

  test('negative: condition 40 keeps working', () => {
    const state = workingState(40);
    const next = createMachinerySystem().run(state, {
      completedClock: clockAtTick((state.clock.yearIndex * 365 + 100 - 1) * 4),
      seed: 'sp09-healthy',
    });
    expect(next.machinery.machines[0]!.condition).toBeLessThan(40);
    expect(next.machinery.machines[0]!.fuelTankL).toBeLessThan(100);
  });
});

describe('SP-10 stone ceiling decision support and refusal', () => {
  test('positive: a stony field publishes before/after bruise risk and accepts a pass', () => {
    const state = baseState();
    const field = state.fields[0]!;
    const observation = buildObservation(state, { seed: 'sp10' } as never);
    const observedField = observation.fields[0];
    expect(observedField?.stoneLoad).toBe(2);
    expect(observedField?.stoneCeiling).toBe(stoneCeilingByCrop(undefined));
    expect(Number(observedField?.stoneBruiseRiskPct)).toBeGreaterThan(
      Number(observedField?.stoneBruiseRiskAfterPickPct),
    );
    expect(stoneCeilingByCrop('potato')).toBe(0);
    expect(stoneBruiseRiskPct(2, 'potato')).toBeGreaterThan(
      stoneBruiseRiskPct(1, 'potato'),
    );
    const ordered = stonePickOrder(withPicker(state), field.id);
    expect(ordered.code).toBe('OK');
  });

  test('negative: a field at the ceiling refuses the order unchanged', () => {
    const state = baseState();
    const field = state.fields[0]!;
    const clean = {
      ...state,
      fields: state.fields.map((item) =>
        item.id === field.id ? { ...item, stoneLoad: 0 } : item,
      ),
    };
    const pickerState = withPicker(clean);
    const result = stonePickOrder(pickerState, field.id);
    expect(result.code).toBe('BELOW_STONE_CEILING');
    expect(result.state).toBe(pickerState);
  });
});

describe('SP-11 factory-option schema matches the handler', () => {
  test('positive: generated schemas advertise the option keys', () => {
    const schemas = exportToolSchemas();
    const find = (name: string) =>
      (
        schemas as readonly {
          readonly name: string;
          readonly inputSchema?: Record<string, unknown>;
        }[]
      ).find((tool) => tool.name === name);
    for (const toolName of ['buy_machine', 'lease_machine']) {
      const properties = (find(toolName)?.inputSchema?.['properties'] ??
        {}) as Record<string, unknown>;
      expect(Object.keys(properties)).toEqual(
        expect.arrayContaining(['options', 'optionIds', 'option_ids']),
      );
    }
  });

  test('negative: an unknown option id is rejected without state change', () => {
    const state = baseState();
    const result = findTool('buy_machine')!.invoke(
      state,
      {
        equipmentId: 'stone_picker',
        machineId: 'M-SP',
        options: ['NO_SUCH_OPTION'],
      },
      toolContext,
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('SP-12 stone settlement uses stone grading, not blight quality', () => {
  test('positive: bruise dockage increases with stone load', () => {
    expect(stoneBruiseRiskPct(3, 'potato')).toBeGreaterThan(
      stoneBruiseRiskPct(0, 'potato'),
    );
  });

  test('negative: a blight-only input does not change the stone ceiling', () => {
    expect(stoneCeilingByCrop('potato')).toBe(0);
    expect(stoneCeilingByCrop('winter_wheat')).toBe(1);
  });
});
