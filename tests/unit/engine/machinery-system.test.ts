/** Machinery system operating hours. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import { machineMaintenanceCostCents } from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';

const catalog = await loadCatalogBundle();

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

// @lat: [[unit-engine#Engine unit tests#machinery system operating hours]]
describe('machinery system operating hours', () => {
  test('does not wear or break machines when active work has not progressed', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-IDLE',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: state.clock.ticks,
        }),
        machine.machineId,
        'W-001',
      ),
      state.clock.ticks + 1,
    );
    const completedClock = {
      ...state.clock,
      ticks: state.clock.ticks + 1,
      phase: 'night' as const,
    };
    const result = createMachinerySystem().run(
      { ...state, workOrders: [active] },
      { completedClock, seed: 'idle-machinery-test' },
    );

    expect(result.machinery.machines[0]).toEqual(machine);
  });

  test('accrues actual progressed hours to the assigned machine', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-OPERATING',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: state.clock.ticks,
        }),
        machine.machineId,
        'W-001',
      ),
      state.clock.ticks,
    );
    const completedClock = {
      ...state.clock,
      ticks: state.clock.ticks + 1,
    };
    const progressed = advanceWorkOrder(active, 2, completedClock.ticks);
    const result = createMachinerySystem().run(
      { ...state, workOrders: [progressed] },
      { completedClock, seed: 'operating-machinery-test' },
    );

    expect(result.machinery.machines[0]?.engineHours).toBe(
      (machine.engineHours ?? 0) + 2,
    );
  });

  test('scales breakdown risk with actual progressed hours', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-BREAKDOWN-HOURS',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: state.clock.ticks,
        }),
        machine.machineId,
        'W-001',
      ),
      state.clock.ticks,
    );
    const completedClock = {
      ...state.clock,
      ticks: state.clock.ticks + 1,
    };
    const progressed = {
      ...active,
      lastProgressTick: completedClock.ticks,
      lastProgressHours: 10,
    };
    const result = createMachinerySystem().run(
      {
        ...state,
        machinery: { machines: [{ ...machine, condition: 40 }] },
        workOrders: [progressed],
      },
      { completedClock, seed: 'hour-risk-8' },
    );

    expect(result.workOrders[0]?.status).toBe('paused_operator');
    expect(result.machinery.machines[0]?.outOfService).toBe(true);
  });

  test('out-of-service machines cannot continue assigned work', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-BROKEN-MACHINE',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: state.clock.ticks,
        }),
        machine.machineId,
        'W-001',
      ),
      state.clock.ticks,
    );
    const queued = createWorkOrder({
      id: 'WO-BROKEN-QUEUED',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: state.clock.ticks,
    });
    const brokenState = {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((candidate) => ({
          ...candidate,
          outOfService: true,
        })),
      },
      workOrders: [active, queued],
    };

    const result = runScheduler(brokenState, 8, state.clock);

    expect(result.progressed).toHaveLength(0);
    expect(
      result.state.workOrders.find((order) => order.id === active.id)?.status,
    ).toBe('paused_operator');
    expect(
      result.state.workOrders.find((order) => order.id === queued.id)?.status,
    ).toBe('proposed');
  });

  test('rejects invalid work-order operating hours', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-INVALID-HOURS',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: state.clock.ticks,
        }),
        machine.machineId,
        'W-001',
      ),
      state.clock.ticks,
    );

    expect(() =>
      assertStateInvariants({
        ...state,
        workOrders: [{ ...active, lastProgressHours: Number.NaN }],
      }),
    ).toThrow('work order WO-INVALID-HOURS has invalid progress hours');
  });

  test('runs scheduled maintenance at Night and resets the service interval', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const scheduledMachine = {
      ...machine,
      condition: 50,
      engineHours: 120,
      lastServiceEngineHours: 20,
      maintenanceScheduled: true,
    };
    const costCents = machineMaintenanceCostCents(scheduledMachine);
    const nightState = {
      ...state,
      clock: clockOn(state.clock.yearIndex, state.clock.day, 'night'),
      machinery: {
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? scheduledMachine
            : candidate,
        ),
      },
    };
    const result = createMachinerySystem().run(nightState, {
      completedClock: clockOn(
        state.clock.yearIndex,
        state.clock.day,
        'evening',
      ),
      seed: 'maintenance-test',
    });
    const serviced = result.machinery.machines[0];

    expect(serviced).toMatchObject({
      condition: 100,
      engineHours: 120,
      lastServiceEngineHours: 120,
      maintenanceScheduled: false,
    });
    expect(result.finance.cashCents).toBe(state.finance.cashCents - costCents);
    expect(accountBalanceCents(result.ledger, 'repairs')).toBe(costCents);
    expect(
      result.notices.some((notice) => notice.code === 'MAINTENANCE_COMPLETED'),
    ).toBe(true);
    assertLedgerBalanced(result.ledger);
  });

  test('reports and clears scheduled maintenance that cannot be funded', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const scheduledMachine = {
      ...machine,
      maintenanceScheduled: true,
    };
    // The routine-service quote now scales with the condition it restores, so
    // short cash (not a caller-stamped purchase cost) is what defers it.
    const shortCashState = {
      ...state,
      finance: { ...state.finance, cashCents: 1 },
    };
    const nightState = {
      ...shortCashState,
      clock: clockOn(
        shortCashState.clock.yearIndex,
        shortCashState.clock.day,
        'night',
      ),
      machinery: {
        machines: shortCashState.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? scheduledMachine
            : candidate,
        ),
      },
    };
    const result = createMachinerySystem().run(nightState, {
      completedClock: clockOn(
        state.clock.yearIndex,
        state.clock.day,
        'evening',
      ),
      seed: 'maintenance-cash-test',
    });

    expect(result.machinery.machines[0]?.maintenanceScheduled).toBe(false);
    expect(
      result.notices.some((notice) => notice.code === 'MAINTENANCE_DEFERRED'),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createMachinerySystem).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(machineMaintenanceCostCents).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
