/** Regressions for agent-readiness-v6 adaptive strategy-switching farmer findings (F15). */
import { describe, expect, test } from 'bun:test';
import { createRun, stateHash } from '../../src/farmbench/engine/facade.ts';
import {
  activateHerdWorkOrder,
  scheduleHerdWorkDay,
} from '../../src/farmbench/engine/herd-work.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

describe('F15-02 livestock retirement settles herd-linked state', () => {
  test('retire_enterprise livestock cancels herd work, closes sessions, clears automation and culls genetics', async () => {
    const run = await createRun({ seed: 'v6-retire-livestock' });
    const session = createSession(run);
    const starting = session.run.state;
    const booked = scheduleHerdWorkDay(
      starting,
      'H-001',
      'weigh',
      5,
      starting.clock,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const workOrderId = booked.data['workOrderId'] as string;
    const activated = activateHerdWorkOrder(
      booked.state,
      workOrderId,
      'W-owner',
    );
    expect(activated.ok).toBe(true);
    if (!activated.ok) return;
    const withSeams = {
      ...activated.state,
      automation: {
        rules: [
          {
            id: 'AUTO-HERD-1',
            kind: 'auto_feeder' as const,
            herdId: 'H-001',
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
      genetics: {
        records: [
          {
            id: 'GEN-1',
            herdId: 'H-001',
            speciesId: 'layer',
            role: 'reference' as const,
            status: 'active' as const,
          },
        ],
      },
    } satisfies FarmState;
    assertStateInvariants(withSeams);
    session.run = { ...session.run, state: withSeams };

    const retired = await invokeTool(session, 'retire_enterprise', {
      target: 'livestock',
    });
    expect(retired.code).toBe('OK');
    const data = retired.data as {
      retiredHerdIds: string[];
      cancelledWorkOrderIds: string[];
      closedSessionIds: string[];
      removedAutomationRuleIds: string[];
      culledGeneticsRecordIds: string[];
    };
    expect(data.retiredHerdIds).toContain('H-001');
    expect(data.cancelledWorkOrderIds).toContain(workOrderId);
    expect(data.closedSessionIds).toContain(booked.data['id'] as string);
    expect(data.removedAutomationRuleIds).toContain('AUTO-HERD-1');
    expect(data.culledGeneticsRecordIds).toContain('GEN-1');
    expect(session.run.state.livestock).toHaveLength(0);
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.id === workOrderId,
    );
    expect(order?.status).toBe('cancelled');
    expect(
      session.run.state.extendedSystems?.herdWork?.sessions.every(
        (item) => item.complete,
      ),
    ).toBe(true);
    expect(session.run.state.automation?.rules).toHaveLength(0);
    expect(session.run.state.genetics?.records?.[0]?.status).toBe('culled');
    assertStateInvariants(session.run.state);

    const missing = await invokeTool(session, 'retire_enterprise', {
      target: 'livestock',
    });
    expect(missing.code).toBe('NOT_FOUND');
  });
});

describe('F15-04 fire_worker refuses live work orders', () => {
  async function hiredSession(seed: string) {
    const run = await createRun({ seed });
    const session = createSession(run);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hire.code).toBe('OK');
    return { session, workerId: (hire.data as { id: string }).id };
  }

  test('a worker bound to a live order is refused with the order id and enabling tool', async () => {
    const { session, workerId } = await hiredSession('v6-fire-bound');
    const booked = scheduleHerdWorkDay(
      session.run.state,
      'H-001',
      'weigh',
      5,
      session.run.state.clock,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const workOrderId = booked.data['workOrderId'] as string;
    const activated = activateHerdWorkOrder(
      booked.state,
      workOrderId,
      workerId,
    );
    expect(activated.ok).toBe(true);
    if (!activated.ok) return;
    session.run = { ...session.run, state: activated.state };
    const before = session.run.state;
    const refused = await invokeTool(session, 'fire_worker', { workerId });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(
      (refused.data as { workOrderIds?: string[] }).workOrderIds,
    ).toContain(workOrderId);
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'cancel_work_order',
    );
    expect(session.run.state).toBe(before);
    assertStateInvariants(session.run.state);
  });

  test('firing an unbound worker closes open task assignments and settles final pay', async () => {
    const { session, workerId } = await hiredSession('v6-fire-clean');
    const state = session.run.state;
    const withTask = {
      ...state,
      taskAssignments: [
        ...(state.taskAssignments ?? []),
        {
          id: 'TASK-OPEN-1',
          kind: 'records_filing' as const,
          workerId,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          status: 'accepted' as const,
        },
      ],
    };
    const withPay = {
      ...withTask,
      labour: {
        ...withTask.labour,
        workers: (withTask.labour?.workers ?? []).map((worker) =>
          worker.id === workerId
            ? { ...worker, payAccruedCents: 1_200 }
            : worker,
        ),
      },
    };
    session.run = { ...session.run, state: withPay };
    const fired = await invokeTool(session, 'fire_worker', { workerId });
    expect(fired.code).toBe('OK');
    const data = fired.data as {
      finalPayCents: number;
      closedTaskIds?: string[];
    };
    expect(data.finalPayCents).toBe(1_200);
    expect(data.closedTaskIds).toContain('TASK-OPEN-1');
    const task = session.run.state.taskAssignments?.find(
      (entry) => entry.id === 'TASK-OPEN-1',
    );
    expect(task?.status).toBe('failed');
    expect(task?.attendance).toBe('no_show');
    expect(task?.blockers).toContain('worker_terminated');
    expect(session.run.state.labour?.wagesPayableCents ?? 0).toBeGreaterThan(0);
    assertStateInvariants(session.run.state);
  });
});

describe('F15-05 set_resume_conditions paused-order gate', () => {
  test('rejects a non-paused order and stores gates only on a paused order', async () => {
    const run = await createRun({ seed: 'v6-resume-conditions' });
    const session = createSession(run);
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    const id = (proposed.data as { id?: string }).id ?? 'WO-001';
    const queued = await invokeTool(session, 'set_resume_conditions', {
      workOrderId: id,
      conditions: { min_soil_temp: 5 },
    });
    expect(queued.code).toBe('VALIDATION_ERROR');
    expect((queued.data as { reason?: string }).reason).toBe(
      'order is not paused',
    );
    expect(
      session.run.state.workOrders.find((order) => order.id === id)
        ?.resumeConditions,
    ).toBeUndefined();

    const pausedState = {
      ...session.run.state,
      workOrders: session.run.state.workOrders.map((order) =>
        order.id === id
          ? { ...order, status: 'paused_weather' as const }
          : order,
      ),
    };
    session.run = { ...session.run, state: pausedState };
    const set = await invokeTool(session, 'set_resume_conditions', {
      workOrderId: id,
      conditions: {
        min_soil_temp: 5,
        smoke_index_max: 30,
        lightning_clear: true,
      },
    });
    expect(set.code).toBe('OK');
    expect(
      session.run.state.workOrders.find((order) => order.id === id)
        ?.resumeConditions,
    ).toMatchObject({
      min_soil_temp: 5,
      smoke_index_max: 30,
      lightning_clear: true,
    });

    const unknown = await invokeTool(session, 'set_resume_conditions', {
      workOrderId: id,
      conditions: { mystery_key: 1 },
    });
    expect(unknown.code).toBe('VALIDATION_ERROR');
    const outOfRange = await invokeTool(session, 'set_resume_conditions', {
      workOrderId: id,
      conditions: { min_soil_temp: 999 },
    });
    expect(outOfRange.code).toBe('VALIDATION_ERROR');
  });
});

describe('F15-06 opening scenario selection through createRun', () => {
  test('selects a documented seed-varied opening and records it in provenance', async () => {
    const standard = await createRun({ seed: 'v6-opening' });
    const variant = await createRun({
      seed: 'v6-opening',
      openingScenarioId: 'seed-varied-a',
    });
    const replay = await createRun({
      seed: 'v6-opening',
      openingScenarioId: 'seed-varied-a',
    });
    expect(variant.state.runConfig?.openingScenarioId).toBe('seed-varied-a');
    expect(stateHash(variant.state)).toBe(stateHash(replay.state));
    expect(stateHash(variant.state)).not.toBe(stateHash(standard.state));
    assertStateInvariants(variant.state);
  });

  test('rejects an unknown opening scenario id', async () => {
    await expect(
      createRun({
        seed: 'v6-opening-bad',
        openingScenarioId: 'missing-opening',
      }),
    ).rejects.toThrow(/unknown opening scenario/);
  });
});
