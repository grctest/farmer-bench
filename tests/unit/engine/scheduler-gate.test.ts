/** Scripted capacity gate: scheduled work respects machine and labour capacity. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { phaseCapacity } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  postWorkOrderCosts,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

const catalog = await loadCatalogBundle();

describe('scripted capacity gate', () => {
  test('a tillage work order consumes capacity and posts balanced fuel costs', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );

    const proposed = createWorkOrder({
      id: 'WO-TILL-001',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
      machineId: 'chisel_plow_12ft',
      operatorId: 'W-001',
    });
    const reserved = reserveWorkOrder(proposed, 'chisel_plow_12ft', 'W-001');
    const active = activateWorkOrder(reserved, 0);
    let current = { ...state, workOrders: [active] };

    const before = stateHash(current);
    let progressed = false;
    for (let day = 0; day < 5; day += 1) {
      const capacity = phaseCapacity(current.clock, {
        crew: 1,
        machines: 1,
        trucks: 0,
      });
      const result = runScheduler(current, capacity.fieldHours);
      current = {
        ...result.state,
        clock: advancePhase(result.state.clock),
      };
      if (current.workOrders[0]?.status === 'complete') {
        progressed = true;
        current = postWorkOrderCosts(
          current,
          current.workOrders[0],
          plan.timeHours * 12,
          plan.timeHours,
        );
        break;
      }
    }

    expect(progressed).toBe(true);
    expect(current.workOrders[0]?.status).toBe('complete');
    expect(current.workOrders[0]?.progressPct).toBe(100);
    assertLedgerBalanced(current.ledger);
    expect(stateHash(current)).not.toBe(before);
  });

  test('phase capacity queues lower-priority active work instead of double-booking', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const firstMachine = state.machinery.machines[0];
    const secondMachine = state.machinery.machines[1];
    if (
      field === undefined ||
      firstMachine === undefined ||
      secondMachine === undefined
    ) {
      throw new Error('starting farm is missing scheduler fixtures');
    }

    const secondField = { ...field, id: 'F-002' };
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const highPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-HIGH',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          priority: 10,
          createdTick: 0,
        }),
        firstMachine.machineId,
        'W-owner',
      ),
      0,
    );
    const lowPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-LOW',
          operation: 'till',
          fieldId: secondField.id,
          acres: secondField.acres,
          plan,
          priority: 0,
          createdTick: 0,
        }),
        secondMachine.machineId,
        'W-002',
      ),
      0,
    );
    const seeded = {
      ...state,
      fields: [field, secondField],
      workOrders: [lowPriority, highPriority],
    };

    const result = runScheduler(seeded, 2, state.clock, {
      crew: 1,
      machines: 1,
      trucks: 0,
    });

    expect(result.progressed.map(({ order }) => order.id)).toEqual(['WO-HIGH']);
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-HIGH')
        ?.progressPct,
    ).toBeGreaterThan(0);
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-LOW'),
    ).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      pausedReason: 'phase_capacity',
    });
  });

  test('weather-paused work retains its machine slot before other work advances', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const firstMachine = state.machinery.machines[0];
    const secondMachine = state.machinery.machines[1];
    if (
      field === undefined ||
      firstMachine === undefined ||
      secondMachine === undefined
    ) {
      throw new Error('starting farm is missing scheduler fixtures');
    }

    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const highPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-WET',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          priority: 10,
          createdTick: 0,
        }),
        firstMachine.machineId,
        'W-owner',
      ),
      0,
    );
    const lowPriority = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-DRY',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          priority: 0,
          createdTick: 0,
        }),
        secondMachine.machineId,
        'W-002',
      ),
      0,
    );
    const wetField = { ...field, trafficable: false };

    const result = runScheduler(
      { ...state, fields: [wetField], workOrders: [lowPriority, highPriority] },
      2,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(
      result.state.workOrders.find((order) => order.id === 'WO-WET'),
    ).toMatchObject({
      status: 'paused_weather',
      machineId: firstMachine.machineId,
      operatorId: null,
    });
    expect(
      result.state.workOrders.find((order) => order.id === 'WO-DRY'),
    ).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      pausedReason: 'phase_capacity',
    });
    expect(result.progressed).toHaveLength(0);
  });

  test('active work pauses when its assigned machine is no longer available', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-SOLD-MACHINE',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        'M-SOLD',
        'W-001',
      ),
      0,
    );

    const result = runScheduler(
      { ...state, workOrders: [active] },
      2,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );

    expect(result.progressed).toHaveLength(0);
    expect(result.state.workOrders[0]).toMatchObject({
      status: 'paused_operator',
      pausedReason: 'assigned machine unavailable',
    });
  });

  test('worn machines progress more slowly without reducing operating hours', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing scheduler fixtures');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-WORN-MACHINE',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        machine.machineId,
        'W-001',
      ),
      0,
    );
    const resources = { crew: 1, machines: 1, trucks: 0 };
    const runAtCondition = (condition: number) =>
      runScheduler(
        {
          ...state,
          machinery: {
            machines: state.machinery.machines.map((candidate) =>
              candidate.machineId === machine.machineId
                ? { ...candidate, condition }
                : candidate,
            ),
          },
          workOrders: [active],
        },
        2,
        state.clock,
        resources,
      );

    const normal = runAtCondition(70);
    const worn = runAtCondition(40);

    expect(worn.progressed[0]?.order.progressPct).toBeLessThan(
      normal.progressed[0]?.order.progressPct ?? 0,
    );
    expect(worn.progressed[0]?.hours).toBe(2);
    expect(worn.progressed[0]?.order.lastProgressHours).toBe(2);
  });
});
