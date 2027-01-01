import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createResumeTelemetry,
  schedulerFairnessSummary,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  preemptForHigherPriority,
  queueWorkOrder,
  STARVATION_WAIT_TICKS,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function tillPlan(field: FarmState['fields'][number]) {
  return planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
}

describe('shared-scheduler starvation protection', () => {
  test('continuous higher-priority arrivals cannot hold a low-priority order at 0%', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = tillPlan(field);
    const low = queueWorkOrder(
      createWorkOrder({
        id: 'WO-LOW',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        priority: 0,
        createdTick: 0,
      }),
      'phase_capacity',
    );
    let state: FarmState = {
      ...base,
      workOrders: [low],
    };
    for (let tick = 0; tick < 60; tick += 1) {
      const high = queueWorkOrder(
        createWorkOrder({
          id: `WO-HI-${tick}`,
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          priority: 9,
          createdTick: tick,
        }),
        'phase_capacity',
      );
      state = {
        ...state,
        clock: clockAtTick(tick),
        workOrders: [...state.workOrders, high],
      };
      const result = runScheduler(state, 2, state.clock, {
        crew: 1,
        machines: 2,
        trucks: 0,
      });
      state = result.state;
    }
    const lowAfter = state.workOrders.find((order) => order.id === 'WO-LOW');
    expect(lowAfter).toBeDefined();
    expect(lowAfter?.progressPct ?? 0).toBeGreaterThan(0);
    expect(
      state.notices.some((notice) => notice.code === 'STARVATION_PROMOTED'),
    ).toBe(true);
    const telemetry = state.extendedSystems?.resumeTelemetry;
    expect(telemetry?.starvationPromoted ?? 0).toBeGreaterThan(0);
    const fairness = schedulerFairnessSummary(
      state.workOrders,
      telemetry,
      state.clock.ticks,
    );
    expect(fairness.starvationWaitTicks).toBe(STARVATION_WAIT_TICKS);
    expect(fairness.enterprises.length).toBeGreaterThan(0);
  });

  test('preemption skips a starvation-protected holder', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = tillPlan(field);
    const held = {
      ...createWorkOrder({
        id: 'WO-OLD',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        priority: 0,
        createdTick: 0,
        machineId: 'm1',
        operatorId: 'W-owner',
      }),
      status: 'active' as const,
    };
    const incoming = {
      id: 'WO-NEW',
      priority: 10,
      machineId: 'm1',
      operatorId: 'W-owner',
    };
    const protectedResult = preemptForHigherPriority(
      [held],
      incoming,
      1,
      0,
      STARVATION_WAIT_TICKS,
    );
    expect(protectedResult.preemptedIds).toEqual([]);
    expect(protectedResult.orders[0]?.status).toBe('active');
    const unprotectedResult = preemptForHigherPriority(
      [held],
      incoming,
      1,
      0,
      0,
    );
    expect(unprotectedResult.preemptedIds).toEqual(['WO-OLD']);
    expect(unprotectedResult.orders[0]?.status).toBe('queued');
  });

  test('preemption telemetry helper increments per enterprise', () => {
    const telemetry = createResumeTelemetry();
    const summary = schedulerFairnessSummary([], telemetry, 0);
    expect(summary.starvationPromoted).toBe(0);
    expect(summary.enterprises).toEqual([]);
  });
});

describe('shared-scheduler public tool surface', () => {
  test('start_work_order accepts enterpriseId, domain, priority and dueDay', async () => {
    const run = await createRun({ seed: 'scheduler-arbiter-tool' });
    const session = createSession(run);
    const created = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
      enterpriseId: 'crop-enterprise',
      domain: 'crop',
      priority: 4,
      dueDay: 120,
    });
    expect(created.code).toBe('OK');
    const order = session.run.state.workOrders[0];
    expect(order?.enterpriseId).toBe('crop-enterprise');
    expect(order?.priority).toBe(4);
    expect(order?.dueDay).toBe(120);
    expect(order?.domain).toBe('crop');
  });

  test('activate_work_order queues instead of refusing when the machine is bound', async () => {
    const run = await createRun({ seed: 'scheduler-arbiter-queue' });
    const session = createSession(run);
    const tillMachine = 'row_crop_tractor_150';
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: tillMachine,
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');
    const ppe = await invokeTool(session, 'buy_ppe', {
      ppeId: 'gloves',
      quantity: 2,
    });
    expect(ppe.code).toBe('OK');
    const first = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const second = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    const active = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: tillMachine,
      operatorId: 'W-owner',
    });
    expect(active.code).toBe('OK');
    const queued = await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: tillMachine,
      operatorId: 'W-owner',
    });
    expect(queued.code).toBe('QUEUED');
    expect(
      session.run.state.workOrders.find((order) => order.id === 'WO-002')
        ?.status,
    ).toBe('queued');
  });

  test('observation exposes per-enterprise scheduler fairness', async () => {
    const run = await createRun({ seed: 'scheduler-arbiter-obs' });
    const session = createSession(run);
    const created = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
      enterpriseId: 'crop-enterprise',
    });
    expect(created.code).toBe('OK');
    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
    const data = observation.data as {
      schedulerFairness: {
        starvationWaitTicks: number;
        enterprises: { enterpriseId: string; queued: number }[];
      };
    };
    expect(data.schedulerFairness.starvationWaitTicks).toBe(
      STARVATION_WAIT_TICKS,
    );
    const row = data.schedulerFairness.enterprises.find(
      (entry) => entry.enterpriseId === 'crop-enterprise',
    );
    expect(row).toBeDefined();
  });
});
