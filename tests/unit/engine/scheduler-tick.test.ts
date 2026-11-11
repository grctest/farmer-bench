/** Scheduler wired into tick. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSchedulerSystem,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();

describe('scheduler wired into tick', () => {
  test('advances a work order and posts costs on completion', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === 'chisel_plow_12ft',
    );
    if (field === undefined || machine === undefined) {
      throw new Error('missing field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const proposed = createWorkOrder({
      id: 'WO-TILL-002',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
      machineId: 'chisel_plow_12ft',
      operatorId: 'W-001',
    });
    const active = activateWorkOrder(
      reserveWorkOrder(proposed, 'chisel_plow_12ft', 'W-001'),
      0,
    );
    const seeded = { ...state, workOrders: [active] };
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
    });

    let current = seeded;
    let completed = false;
    for (let i = 0; i < 20; i += 1) {
      current = runTick(current, [scheduler]);
      if (current.workOrders[0]?.status === 'complete') {
        completed = true;
        break;
      }
    }
    expect(completed).toBe(true);
    assertLedgerBalanced(current.ledger);
    expect(current.notices.some((n) => n.code === 'WORK_ORDER_COMPLETE')).toBe(
      true,
    );
    expect(
      current.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.engineHours,
    ).toBeGreaterThan(machine.engineHours ?? 0);
  });

  test('night tick with no field hours does not charge work-order costs', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');

    let nightState = state;
    for (let index = 0; index < 3; index += 1) {
      nightState = {
        ...nightState,
        clock: advancePhase(nightState.clock),
      };
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-NIGHT',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
          machineId: machine.machineId,
          operatorId: 'W-owner',
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const seeded = { ...nightState, workOrders: [active] };
    const cashBefore = seeded.finance.cashCents;
    const scheduler = createSchedulerSystem({
      resources: { crew: 1, machines: 1, trucks: 0 },
    });

    const next = runTick(seeded, [scheduler]);

    expect(next.workOrders[0]?.progressPct).toBe(0);
    expect(next.finance.cashCents).toBe(cashBefore);
    assertLedgerBalanced(next.ledger);
  });

  test('dispatches the highest-priority queued work when capacity frees', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const operationPlan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const fastPlan = { ...operationPlan, areaRateAcH: 100 };
    const first = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-FIRST',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan: fastPlan,
          createdTick: 0,
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const lowPriorityQueued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-QUEUED-LOW',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: operationPlan,
        createdTick: 1,
        priority: 1,
      }),
      'phase_capacity',
    );
    const highPriorityQueued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-QUEUED-HIGH',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: operationPlan,
        createdTick: 2,
        priority: 2,
      }),
      'phase_capacity',
    );

    const result = runScheduler(
      {
        ...state,
        workOrders: [first, lowPriorityQueued, highPriorityQueued],
      },
      1,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.state.workOrders[0]?.status).toBe('complete');
    expect(result.state.workOrders[1]).toMatchObject({
      id: 'WO-QUEUED-LOW',
      status: 'queued',
    });
    expect(result.state.workOrders[2]).toMatchObject({
      id: 'WO-QUEUED-HIGH',
      status: 'active',
      machineId: expect.any(String),
      operatorId: 'W-owner',
    });
    expect(result.progressed.map(({ order }) => order.id)).toEqual([
      'WO-FIRST',
    ]);
  });

  test('does not dispatch queued work without field hours', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const operationPlan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const queued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-QUEUED-NIGHT',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: operationPlan,
        createdTick: 0,
      }),
      'phase_capacity',
    );

    const result = runScheduler(
      { ...state, workOrders: [queued] },
      0,
      { ...state.clock, phase: 'night' },
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.state.workOrders[0]?.status).toBe('queued');
  });

  test('automatically resumes weather-paused work when resources recover', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing starting field or machine');
    }
    const operationPlan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-WEATHER-RESUME',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan: { ...operationPlan, areaRateAcH: 100 },
          createdTick: 0,
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const paused = pauseWorkOrder(
      active,
      'weather',
      'field not trafficable',
      state.clock.day,
    );

    const result = runScheduler(
      { ...state, workOrders: [paused] },
      1,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.state.workOrders[0]?.status).toBe('complete');
    expect(result.progressed.map(({ order }) => order.id)).toEqual([
      'WO-WEATHER-RESUME',
    ]);
  });
});
