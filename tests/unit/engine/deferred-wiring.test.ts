/** Deferred wiring: two-way delegation, owner gates, infrastructure consumers, heat. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { delegateWorkOrder } from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { heatInjuryFactor } from '../../../src/farmbench/engine/safety-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#deferred wiring]]
describe('deferred wiring', () => {
  test('blockers, refusal and re-instruction form a two-way task loop', async () => {
    const run = await createRun({ seed: 'deferred-two-way' });
    const session = createSession(run);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'field',
      skill: 1,
      hourlyWageCents: 1800,
      reliabilityScore: 0.98,
      noShowProb: 0,
    });
    expect(hire.code).toBe('OK');
    const workerId = (hire.data as { id: string }).id;
    const assigned = await invokeTool(session, 'assign_task', {
      kind: 'fence_patrol',
      workerId,
      instructionText: 'Patrol the north fence on F-001 and report gaps today',
      targetId: 'F-001',
    });
    expect(assigned.code).toBe('OK');
    const taskId = (session.run.state.taskAssignments ?? [])[0]?.id ?? '';
    expect(
      await invokeTool(session, 'report_task_blocker', {
        taskId,
        note: 'Gate is locked',
      }),
    ).toMatchObject({ code: 'OK' });
    expect(
      await invokeTool(session, 'request_task_clarification', {
        taskId,
        question: 'Which section first?',
      }),
    ).toMatchObject({ code: 'OK' });
    const refused = await invokeTool(session, 'refuse_task', {
      taskId,
      reason: 'Unsecured gate is unsafe',
    });
    expect(refused.code).toBe('OK');
    expect(session.run.state.taskAssignments?.[0]?.status).toBe('refused');
    const reinstructed = await invokeTool(session, 'reinstruct_task', {
      taskId,
      instructionText:
        'Patrol the east fence on F-001 only after the gate is secured, stop at dusk',
    });
    expect(reinstructed.code).toBe('OK');
    expect(session.run.state.taskAssignments?.[0]?.status).toBe('accepted');
    expect(session.run.state.taskAssignments?.[0]?.blockers).toHaveLength(0);
  });

  test('queued work orders can be delegated to a qualified hand', async () => {
    const run = await createRun({ seed: 'deferred-wo' });
    const session = createSession(run);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hire.code).toBe('OK');
    const workerId = (hire.data as { id: string }).id;
    const trained = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId,
      specialty: 'machine_operator',
    });
    expect(trained.code).toBe('OK');
    const start = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
    });
    expect(start.code).toBe('OK');
    const orderId = (start.data as { id: string }).id;
    const delegated = await invokeTool(session, 'delegate_work_order', {
      workOrderId: orderId,
      workerId,
    });
    expect(delegated.code).toBe('OK');
    expect(
      session.run.state.workOrders.find((order) => order.id === orderId)
        ?.operatorId,
    ).toBe(workerId);
  });

  test('foremen cannot re-delegate critical chores', async () => {
    const run = await createRun({ seed: 'deferred-foreman' });
    const session = createSession(run);
    const foreman = await invokeTool(session, 'hire_worker', {
      role: 'foreman',
      skill: 1.4,
      hourlyWageCents: 2800,
    });
    const hand = await invokeTool(session, 'hire_worker', {
      role: 'field',
      skill: 0.9,
      hourlyWageCents: 1800,
      reliabilityScore: 0.98,
      noShowProb: 0,
    });
    expect(foreman.code).toBe('OK');
    expect(hand.code).toBe('OK');
    const managerId = (foreman.data as { id: string }).id;
    const workerId = (hand.data as { id: string }).id;
    const critical = await invokeTool(session, 'assign_task', {
      kind: 'night_check',
      workerId,
      managerId,
      instructionText: 'Check all stock tonight and report any issues',
    });
    expect(critical.code).toBe('FOREMAN_NOT_AUTHORISED');
    const routine = await invokeTool(session, 'assign_task', {
      kind: 'fence_patrol',
      workerId,
      managerId,
      instructionText: 'Patrol the north fence on F-001 and report gaps',
      targetId: 'F-001',
    });
    expect(routine.code).toBe('OK');
    expect(session.run.state.taskAssignments?.[0]?.assignedBy).toBe('foreman');
  });

  test('an injured owner is blocked from gated tools and hiring costs a premium', async () => {
    const run = await createRun({ seed: 'deferred-owner-gate' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          ownerInjury: {
            unavailable: true,
            sinceDay: 1,
            sinceYearIndex: 0,
            waitingDays: 0,
            disabilityEnrolled: false,
            waitingPeriodDays: 7,
            sickPayCentsPerDay: 15000,
            blockedCapabilities: ['bin_entry'],
            severity: 1,
            kind: 'respiratory',
            recoveryDaysRemaining: 3,
          },
        },
      },
    };
    const gated = await invokeTool(session, 'bin_entry', {
      oxygenPct: 21,
      harnessUsed: true,
      standbyObserver: true,
    });
    expect(gated.code).toBe('OWNER_CAPABILITY_BLOCKED');
    const hiring = await invokeTool(session, 'hire_worker', {
      role: 'field',
      skill: 1,
      hourlyWageCents: 1800,
    });
    expect(hiring.code).toBe('OK');
    expect(
      (hiring.data as { urgencyPremiumCents?: number }).urgencyPremiumCents,
    ).toBeGreaterThan(0);
  });

  test('failed infrastructure blocks irrigation and pasture assignment', async () => {
    const run = await createRun({ seed: 'deferred-infra' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          infrastructure: {
            assets: [
              {
                id: 'INFRA-TEST-WELL',
                kind: 'well',
                fieldId,
                conditionPct: 0,
                dueDay: 100,
                repairCostCents: 1000,
                failed: true,
              },
              {
                id: 'INFRA-TEST-FENCE',
                kind: 'fence',
                fieldId,
                conditionPct: 0,
                dueDay: 100,
                repairCostCents: 1000,
                failed: true,
              },
            ],
          },
        },
      },
    };
    const irrigation = await invokeTool(session, 'irrigate_field', {
      fieldId,
      mm: 5,
    });
    expect(irrigation.code).toBe('IRRIGATION_ASSET_FAILED');
    const pasture = await invokeTool(session, 'manage_pasture', {
      fieldId,
      action: 'assign',
      acres: 10,
    });
    expect(pasture.code).toBe('PASTURE_ASSET_FAILED');
  });

  test('a delegated work order keeps its hand through scheduler dispatch', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const machine = base.machinery.machines.find(
      (candidate) => candidate.machineId === 'chisel_plow_12ft',
    );
    if (field === undefined || machine === undefined) {
      throw new TypeError('missing field or machine');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const hired = {
      id: 'W-DELEGATED',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    const queued = queueWorkOrder(
      createWorkOrder({
        id: 'WO-DELEGATE-1',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        priority: 1,
        createdTick: 0,
      }),
      'test delegation queue',
    );
    const seeded = {
      ...base,
      labour: { workers: [hired], wagesPayableCents: 0 },
      workerSeams: [{ workerId: hired.id, specialty: 'machine_operator' }],
      workOrders: [queued],
    };
    const delegated = delegateWorkOrder(seeded, 'WO-DELEGATE-1', 'W-DELEGATED');
    expect(delegated.ok).toBe(true);
    if (!delegated.ok) throw new TypeError('delegate failed');
    const result = runScheduler(delegated.state, 24, delegated.state.clock, {
      crew: 1,
      machines: 1,
      trucks: 0,
    });
    const dispatched = result.state.workOrders.find(
      (order) => order.id === 'WO-DELEGATE-1',
    );
    expect(dispatched?.operatorId).toBe('W-DELEGATED');
    expect(dispatched?.status).not.toBe('queued');
  });

  test('delegating a proposed order queues it so the scheduler can dispatch it', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const proposed = createWorkOrder({
      id: 'WO-PROPOSED-DELEGATE',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      priority: 1,
      createdTick: 0,
    });
    expect(proposed.status).toBe('proposed');
    const hired = {
      id: 'W-PROPOSED',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    const seeded = {
      ...base,
      labour: { workers: [hired], wagesPayableCents: 0 },
      workerSeams: [{ workerId: hired.id, specialty: 'machine_operator' }],
      workOrders: [proposed],
    };
    const delegated = delegateWorkOrder(
      seeded,
      'WO-PROPOSED-DELEGATE',
      'W-PROPOSED',
    );
    expect(delegated.ok).toBe(true);
    if (!delegated.ok) throw new TypeError('delegate failed');
    const order = delegated.state.workOrders[0];
    expect(order?.status).toBe('queued');
    expect(order?.operatorId).toBe('W-PROPOSED');
    const result = runScheduler(delegated.state, 24, delegated.state.clock, {
      crew: 1,
      machines: 1,
      trucks: 0,
    });
    const dispatched = result.state.workOrders.find(
      (candidate) => candidate.id === 'WO-PROPOSED-DELEGATE',
    );
    expect(dispatched?.operatorId).toBe('W-PROPOSED');
    expect(dispatched?.status).not.toBe('queued');
  });

  test('scheduler emits a reassignment notice when a delegated hand is unavailable', () => {
    const base = buildStartingState(catalog);
    const firstField = base.fields[0];
    const secondField = base.fields[1] ?? base.fields[0];
    if (firstField === undefined || secondField === undefined) {
      throw new TypeError('missing fields');
    }
    const planFor = (field: (typeof base.fields)[number]) =>
      planOperation(
        {
          acres: field.acres,
          widthM: field.widthM,
          lengthM: field.lengthM,
        },
        { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
      );
    const worker = (id: string) => ({
      id,
      role: 'operator' as const,
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    });
    const orderA = queueWorkOrder(
      createWorkOrder({
        id: 'WO-REASSIGN-A',
        operation: 'till',
        fieldId: firstField.id,
        acres: firstField.acres,
        plan: planFor(firstField),
        priority: 1,
        createdTick: 0,
      }),
      'test reassignment',
    );
    const orderB = queueWorkOrder(
      createWorkOrder({
        id: 'WO-REASSIGN-B',
        operation: 'till',
        fieldId: secondField.id,
        acres: secondField.acres,
        plan: planFor(secondField),
        priority: 2,
        createdTick: 0,
      }),
      'test reassignment',
    );
    let seeded: FarmState = {
      ...base,
      labour: {
        workers: [worker('W-REASSIGN-1'), worker('W-REASSIGN-2')],
        wagesPayableCents: 0,
      },
      workOrders: [orderA, orderB],
    };
    const first = delegateWorkOrder(seeded, 'WO-REASSIGN-A', 'W-REASSIGN-1');
    if (!first.ok) throw new TypeError('first delegation failed');
    seeded = first.state;
    const second = delegateWorkOrder(seeded, 'WO-REASSIGN-B', 'W-REASSIGN-1');
    if (!second.ok) throw new TypeError('second delegation failed');
    const result = runScheduler(second.state, 24, second.state.clock, {
      crew: 2,
      machines: 2,
      trucks: 0,
    });
    const notice = result.state.notices.find(
      (candidate) => candidate.code === 'WORK_ORDER_REASSIGNED',
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('W-REASSIGN-1');
  });

  test('a foreman can delegate routine orders but not spray or harvest', () => {
    const base = buildStartingState(catalog);
    const foremansSeed = {
      ...base,
      labour: {
        workers: [
          {
            id: 'W-FORE',
            role: 'foreman',
            skill: 1.4,
            hourlyWageCents: 2800,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    const field = foremansSeed.fields[0]?.id ?? 'F-001';
    const tillOrder = {
      id: 'WO-TILL-FORE',
      operation: 'till',
      status: 'queued',
      fieldId: field,
      operatorId: null,
      acres: 10,
      machineId: null,
      priority: 1,
      createdTick: 0,
      progressPct: 0,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: undefined,
      config: {},
    } as unknown as import('../../../src/farmbench/engine/scheduler/work-orders.ts').WorkOrderState;
    const sprayOrder = {
      ...tillOrder,
      id: 'WO-SPRAY-FORE',
      operation: 'spray' as const,
    };
    const harvestOrder = {
      ...tillOrder,
      id: 'WO-HARVEST-FORE',
      operation: 'harvest' as const,
    };
    const withOrders = {
      ...foremansSeed,
      workOrders: [tillOrder, sprayOrder, harvestOrder],
    };
    const isQualified = () => true;
    expect(
      delegateWorkOrder(
        withOrders,
        'WO-TILL-FORE',
        'W-FORE',
        'W-FORE',
        isQualified,
      ).ok,
    ).toBe(true);
    const withHand = {
      ...withOrders,
      labour: {
        workers: [
          ...(withOrders.labour?.workers ?? []),
          {
            id: 'W-HAND',
            role: 'field',
            skill: 0.8,
            hourlyWageCents: 1800,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    const routine = delegateWorkOrder(
      withHand,
      'WO-TILL-FORE',
      'W-HAND',
      'W-FORE',
      isQualified,
    );
    expect(routine.ok).toBe(true);
    const spray = delegateWorkOrder(
      withHand,
      'WO-SPRAY-FORE',
      'W-HAND',
      'W-FORE',
      isQualified,
    );
    expect(spray.ok).toBe(false);
    if (!spray.ok) expect(spray.code).toBe('FOREMAN_NOT_AUTHORISED');
    const harvest = delegateWorkOrder(
      withHand,
      'WO-HARVEST-FORE',
      'W-HAND',
      'W-FORE',
      isQualified,
    );
    expect(harvest.ok).toBe(false);
  });

  test('heat hazard rises with temperature above the field threshold', () => {
    expect(heatInjuryFactor(20)).toBe(1);
    expect(heatInjuryFactor(32)).toBe(1);
    expect(heatInjuryFactor(38)).toBeGreaterThan(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(heatInjuryFactor).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
