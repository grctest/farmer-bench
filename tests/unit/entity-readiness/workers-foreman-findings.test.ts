/**
 * Regression tests for the foreman entity-readiness findings FOR-01..FOR-11
 * (report: prompt_results/entity-readiness/workers/foreman).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceDelegationNight,
  delegateWorkOrder,
  FOREMAN_ALLOWED_OPERATIONS,
  FOREMAN_BLOCKED_OPERATIONS,
  nightAutoVerify,
  verifyTask,
} from '../../../src/farmbench/engine/delegation.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import {
  createLaborSystem,
  rollInjury,
} from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  coachWorker,
  taskReviewScore,
  warnWorker,
} from '../../../src/farmbench/engine/worker-performance.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const SEED = 'workers-foreman-findings';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function hire(
  state: FarmState,
  workerId: string,
  role = 'foreman',
  wageCents?: number,
): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role,
    skill: 1,
    ...(wageCents === undefined ? {} : { hourlyWageCents: wageCents }),
  });
  expect(result.code).toBe('OK');
  return {
    ...result.state,
    workerSeams: (result.state.workerSeams ?? []).map((seam) =>
      seam.workerId === workerId
        ? { ...seam, noShowProb: 0, reliabilityScore: 0.98 }
        : seam,
    ),
  };
}

function withWorker(
  state: FarmState,
  workerId: string,
  patch: Partial<WorkerState>,
): FarmState {
  const workers = (state.labour?.workers ?? []).map((worker) =>
    worker.id === workerId ? { ...worker, ...patch } : worker,
  );
  return {
    ...state,
    labour: {
      workers,
      wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    },
  };
}

function grantPolicy(
  state: FarmState,
  workerId: string,
  reviewThreshold = 0.5,
): FarmState {
  const result = invoke('set_autonomy_policy', state, {
    workerId,
    reviewThreshold,
    autoVerify: true,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function criticalTask(
  id: string,
  managerId: string,
  overrides: Partial<TaskAssignmentState> = {},
): TaskAssignmentState {
  return {
    id,
    kind: 'ditch_mowing',
    workerId: 'W-H1',
    managerId,
    status: 'accepted',
    yearIndex: 0,
    day: 1,
    hours: 4,
    ...overrides,
  };
}

function workOrder(overrides: Partial<WorkOrderState> = {}): WorkOrderState {
  return {
    id: 'WO-1',
    operation: 'spray',
    fieldId: 'F-001',
    acres: 10,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: 0,
    dueDay: null,
    status: 'queued',
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: null,
    lastProgressTick: null,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...overrides,
  };
}

function foremanStaffed(): {
  state: FarmState;
  foremanId: string;
  handId: string;
} {
  let state = hire(base(), 'W-F1', 'foreman');
  state = hire(state, 'W-H1', 'operator');
  const assigned = invoke('assign_report', state, {
    workerId: 'W-H1',
    managerId: 'W-F1',
  });
  expect(assigned.code).toBe('OK');
  return { state: assigned.state, foremanId: 'W-F1', handId: 'W-H1' };
}

describe('FOR-06 refused critical work is held at Night', () => {
  test('a refused critical ticket stays refused and is not auto-verified', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.4);
    const state: FarmState = {
      ...withPolicy,
      clock: { ...withPolicy.clock, yearIndex: 0, day: 2 },
      taskAssignments: [
        criticalTask('TASK-REFUSED', foremanId, {
          status: 'refused',
          refusalReason: 'unsecured gate is unsafe',
        }),
      ],
    };
    const task = state.taskAssignments?.[0];
    if (task === undefined) throw new Error('missing task');
    expect(nightAutoVerify(state, task)).toBe(false);
    const next = advanceDelegationNight(state);
    expect(next.taskAssignments?.[0]?.status).toBe('refused');
    expect(next.taskAssignments?.[0]?.reviewState).toBeUndefined();
  });

  test('an accepted critical ticket under the same policy still auto-verifies', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.4);
    const state: FarmState = {
      ...withPolicy,
      clock: { ...withPolicy.clock, yearIndex: 0, day: 2 },
      taskAssignments: [criticalTask('TASK-ACCEPTED', foremanId)],
    };
    const next = advanceDelegationNight(state);
    expect(next.taskAssignments?.[0]?.status).toBe('verified');
    expect(next.taskAssignments?.[0]?.reviewSource).toBe('auto');
  });

  test('an unreviewed accepted critical ticket without a policy fails closed', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const state: FarmState = {
      ...staffed,
      clock: { ...staffed.clock, yearIndex: 0, day: 2 },
      taskAssignments: [criticalTask('TASK-NOPOLICY', foremanId)],
    };
    const next = advanceDelegationNight(state);
    expect(next.taskAssignments?.[0]?.status).toBe('failed');
  });
});

describe('FOR-01 critical re-open floor is reachable at default hand performance', () => {
  test('a foreman with a clean record re-opens a failed critical ticket held by a default hand', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.8);
    const state: FarmState = {
      ...withPolicy,
      taskAssignments: [
        criticalTask('TASK-PRIOR', foremanId, {
          status: 'verified',
          reviewState: 'reviewed_ok',
        }),
        criticalTask('TASK-FAILED', foremanId, { status: 'failed' }),
      ],
    };
    const task = state.taskAssignments?.[1];
    if (task === undefined) throw new Error('missing task');
    // The hand has no performance seam, so it stays at DEFAULT_PERFORMANCE_SCORE 0.85.
    expect(taskReviewScore(state, task)).toBe(0.85);
    const reviewed = verifyTask(state, 'TASK-FAILED', 'ok', foremanId);
    expect(reviewed.ok).toBe(true);
    if (reviewed.ok) {
      expect(reviewed.state.taskAssignments?.[1]?.status).toBe('verified');
      expect(reviewed.state.taskAssignments?.[1]?.ownerAudited).toBe(true);
    }
  });

  test('a low review quality still cannot re-open a failed critical ticket', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.8);
    const state: FarmState = {
      ...withPolicy,
      taskAssignments: [
        criticalTask('TASK-BAD-PRIOR', foremanId, {
          status: 'verified',
          reviewState: 'reviewed_bad',
        }),
        criticalTask('TASK-FAILED', foremanId, { status: 'failed' }),
      ],
    };
    const result = verifyTask(state, 'TASK-FAILED', 'ok', foremanId);
    expect(result).toMatchObject({
      ok: false,
      code: 'AUTONOMY_POLICY_BLOCKED',
    });
    if (!result.ok) void result;
  });
});

describe('FOR-02 foreman allowlist and allowed operations are published', () => {
  test('the operation allowlist is the complement of the blocklist', () => {
    expect(FOREMAN_ALLOWED_OPERATIONS).toContain('fertilize');
    expect(FOREMAN_ALLOWED_OPERATIONS).toContain('haul');
    for (const blocked of FOREMAN_BLOCKED_OPERATIONS) {
      expect(FOREMAN_ALLOWED_OPERATIONS).not.toContain(blocked);
    }
  });

  test('the observation names each scoped delegation list', () => {
    const { state } = foremanStaffed();
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.foremanChoreAllowlist).toContain('water_round');
    expect(observation.foremanChoreAllowlist).not.toContain('spray');
    expect(observation.foremanAllowedOperations).toContain('fertilize');
    expect(observation.foremanAllowedOperations).not.toContain('spray');
    expect(observation.foremanBlockedOperations).toEqual(['spray', 'harvest']);
  });

  test('a foreman may delegate an allowed operation but not spray', () => {
    const { state: staffed, foremanId, handId } = foremanStaffed();
    const state: FarmState = {
      ...staffed,
      workerSeams: (staffed.workerSeams ?? []).map((seam) => ({
        ...seam,
        spendLimitCents: 10_000_000,
      })),
      workOrders: [
        workOrder({ id: 'WO-FERT', operation: 'fertilize' }),
        workOrder({ id: 'WO-SPRAY', operation: 'spray' }),
      ],
    };
    const allowed = delegateWorkOrder(state, 'WO-FERT', handId, foremanId);
    expect(allowed.ok).toBe(true);
    const blocked = delegateWorkOrder(state, 'WO-SPRAY', handId, foremanId);
    expect(blocked).toMatchObject({
      ok: false,
      code: 'FOREMAN_NOT_AUTHORISED',
    });
  });
});

describe('FOR-05 failed-critical review rejections carry distinct codes', () => {
  test('a non-manager gets NOT_TASK_MANAGER, a hand MANAGER_NOT_FOREMAN', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withOther = hire(staffed, 'W-F2', 'foreman');
    const withPolicy = grantPolicy(withOther, 'W-F2', 0.4);
    const state: FarmState = {
      ...withPolicy,
      taskAssignments: [
        criticalTask('TASK-FAILED', foremanId, { status: 'failed' }),
      ],
    };
    const wrongManager = verifyTask(state, 'TASK-FAILED', 'ok', 'W-F2');
    expect(wrongManager).toMatchObject({ ok: false, code: 'NOT_TASK_MANAGER' });
    const hand = verifyTask(state, 'TASK-FAILED', 'ok', 'W-H1');
    expect(hand).toMatchObject({ ok: false, code: 'MANAGER_NOT_FOREMAN' });
  });

  test('a manager without a policy gets FOREMAN_NOT_AUTHORISED with enablingTool', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const state: FarmState = {
      ...staffed,
      taskAssignments: [
        criticalTask('TASK-FAILED', foremanId, { status: 'failed' }),
      ],
    };
    const result = invoke('verify_task', state, {
      taskId: 'TASK-FAILED',
      outcome: 'ok',
      reviewerId: foremanId,
    });
    expect(result.code).toBe('FOREMAN_NOT_AUTHORISED');
    expect(dataOf(result)['enablingTool']).toBe('set_autonomy_policy');
  });

  test('an exhausted manager gets MANAGER_EXHAUSTED with set_worker_schedule', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.4);
    const exhausted = withWorker(withPolicy, foremanId, { fatigue: 95 });
    const state: FarmState = {
      ...exhausted,
      taskAssignments: [
        criticalTask('TASK-FAILED', foremanId, { status: 'failed' }),
      ],
    };
    const result = invoke('verify_task', state, {
      taskId: 'TASK-FAILED',
      outcome: 'ok',
      reviewerId: foremanId,
    });
    expect(result.code).toBe('MANAGER_EXHAUSTED');
    expect(dataOf(result)['enablingTool']).toBe('set_worker_schedule');
  });

  test('an insufficient review record gets AUTONOMY_POLICY_BLOCKED with hint', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.4);
    const state: FarmState = {
      ...withPolicy,
      taskAssignments: [
        criticalTask('TASK-FAILED', foremanId, { status: 'failed' }),
      ],
    };
    const result = invoke('verify_task', state, {
      taskId: 'TASK-FAILED',
      outcome: 'ok',
      reviewerId: foremanId,
    });
    expect(result.code).toBe('AUTONOMY_POLICY_BLOCKED');
    expect(dataOf(result)['enablingTool']).toBe('set_autonomy_policy');
  });
});

describe('FOR-07 foreman coaching feeds review authority', () => {
  test('warn_worker on the foreman lowers the score used to auto-verify', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.4);
    const task = criticalTask('TASK-CRIT', foremanId);
    const state: FarmState = {
      ...withPolicy,
      taskAssignments: [
        criticalTask('TASK-PRIOR', foremanId, {
          status: 'verified',
          reviewState: 'reviewed_ok',
        }),
        task,
      ],
    };
    const before = taskReviewScore(state, task);
    expect(before).toBe(0.85);
    const warned = warnWorker(state, foremanId);
    expect(warned.ok).toBe(true);
    if (!warned.ok) throw new Error(warned.code);
    expect(taskReviewScore(warned.state, task)).toBeLessThan(before);
  });

  test('coaching the hand raises the score and leaves unrelated workers alone', () => {
    const { state: staffed, foremanId, handId } = foremanStaffed();
    const withPolicy = grantPolicy(staffed, foremanId, 0.4);
    const task = criticalTask('TASK-CRIT', foremanId);
    const withHandScore: FarmState = {
      ...withPolicy,
      workerSeams: (withPolicy.workerSeams ?? []).map((seam) =>
        seam.workerId === handId
          ? { ...seam, performanceScore: 0.6, tasksCompleted: 1 }
          : seam,
      ),
      taskAssignments: [
        criticalTask('TASK-PRIOR', foremanId, {
          status: 'verified',
          reviewState: 'reviewed_ok',
        }),
        task,
      ],
    };
    const before = taskReviewScore(withHandScore, task);
    expect(before).toBe(0.6);
    const coached = coachWorker(withHandScore, handId);
    expect(coached.ok).toBe(true);
    if (!coached.ok) throw new Error(coached.code);
    expect(taskReviewScore(coached.state, task)).toBe(0.65);
  });
});

describe('FOR-03 injury rolling helper is exported', () => {
  test('rollInjury is callable directly', () => {
    expect(typeof rollInjury).toBe('function');
    expect(typeof createLaborSystem).toBe('function');
    const { state: staffed, handId } = foremanStaffed();
    const worker = staffed.labour?.workers.find((entry) => entry.id === handId);
    if (worker === undefined) throw new Error('missing worker');
    // Too few hours worked means no injury, proving the helper is callable.
    expect(
      rollInjury(staffed, { ...worker, fatigue: 0 }, 2, SEED, 1, 0),
    ).toBeUndefined();
  });
});

describe('FOR-08 promotion re-bands the wage to the foreman band', () => {
  test('a below-band hand is clamped to the machinery minimum', () => {
    const state = hire(hire(base(), 'W-F1', 'foreman'), 'W-H1', 'field', 1500);
    const promoted = invoke(
      'promote_worker',
      { ...state },
      {
        workerId: 'W-H1',
      },
    );
    expect(promoted.code).toBe('OK');
    const worker = promoted.state.labour?.workers.find(
      (entry) => entry.id === 'W-H1',
    );
    expect(worker?.role).toBe('foreman');
    expect(worker?.hourlyWageCents).toBe(1800);
    expect(dataOf(promoted)['bandClamped']).toBe(true);
  });

  test('an already in-band wage is unchanged', () => {
    const state = hire(
      hire(base(), 'W-F1', 'foreman'),
      'W-H1',
      'operator',
      2200,
    );
    const promoted = invoke('promote_worker', state, { workerId: 'W-H1' });
    expect(promoted.code).toBe('OK');
    const worker = promoted.state.labour?.workers.find(
      (entry) => entry.id === 'W-H1',
    );
    expect(worker?.hourlyWageCents).toBe(2200);
    expect(dataOf(promoted)['bandClamped']).toBe(false);
  });
});

describe('FOR-09 FOREMAN_NOT_AUTHORISED names the owner path', () => {
  test('assign_task and delegate_work_order return owner delegation hints', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const chore = invoke('assign_task', staffed, {
      kind: 'spray_guard',
      workerId: 'W-H1',
      managerId: foremanId,
      targetId: 'F-001',
      hours: 2,
      instructionText: 'Guard the spray pass on F-001 today',
    });
    expect(chore.code).toBe('FOREMAN_NOT_AUTHORISED');
    expect(dataOf(chore)['ownerMustDelegate']).toBe(true);
    expect(dataOf(chore)['enablingTool']).toBe('assign_task');

    const state: FarmState = { ...staffed, workOrders: [workOrder()] };
    const order = invoke('delegate_work_order', state, {
      workOrderId: 'WO-1',
      workerId: 'W-H1',
      managerId: foremanId,
    });
    expect(order.code).toBe('FOREMAN_NOT_AUTHORISED');
    expect(dataOf(order)['ownerMustDelegate']).toBe(true);
    expect(dataOf(order)['enablingTool']).toBe('delegate_work_order');
    expect(order.state.workOrders[0]?.status).toBe('queued');
  });
});

describe('FOR-10 records_filing requires a resolvable application target', () => {
  test('a targetless or unknown target is rejected without touching state', () => {
    const { state: staffed } = foremanStaffed();
    const missing = invoke('assign_task', staffed, {
      kind: 'records_filing',
      workerId: 'W-H1',
      hours: 1,
      instructionText: 'File the spray records in the binder today',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    expect(dataOf(missing)['field']).toBe('targetId');
    expect(missing.state).toBe(staffed);

    const unknown = invoke('assign_task', staffed, {
      kind: 'records_filing',
      workerId: 'W-H1',
      targetId: 'APP-NOPE',
      hours: 1,
      instructionText: 'File the spray records in the binder today',
    });
    expect(unknown.code).toBe('VALIDATION_ERROR');
    expect(unknown.state).toBe(staffed);
  });

  test('a valid application target increments the record counter', () => {
    const { state: staffed } = foremanStaffed();
    const application = {
      id: 'APP-1',
      certificationId: 'organic',
      status: 'applying' as const,
      startedAt: staffed.clock,
      acres: 10,
      feeCents: 1000,
      recordCount: 0,
    };
    const withApp: FarmState = {
      ...staffed,
      workOrders: [
        workOrder({
          id: 'WO-CERT-HISTORY',
          operation: 'fertilize',
          fieldId: 'F-001',
          status: 'complete',
          dueDay: 1,
          dueYearIndex: 0,
          lastProgressTick: 1,
        }),
      ],
      extendedSystems: {
        ...staffed.extendedSystems,
        certifications: { applications: [application] },
      },
    };
    const filed = invoke('assign_task', withApp, {
      kind: 'records_filing',
      workerId: 'W-H1',
      targetId: 'APP-1',
      fieldId: 'F-001',
      recordKind: 'spray',
      recordDay: withApp.clock.day,
      hours: 1,
      instructionText: 'File the spray records for F-001 in the binder today',
    });
    expect(filed.code).toBe('OK');
    expect(dataOf(filed)['filedApplicationId']).toBe('APP-1');
    expect(
      filed.state.extendedSystems?.certifications?.applications[0]?.recordCount,
    ).toBe(1);
  });
});

describe('FOR-11 crew observation publishes time off and availability', () => {
  test('a resting foreman reports timeOffDays and available false', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const resting = withWorker(staffed, foremanId, { timeOffDays: 2 });
    const observation = buildObservation(resting, { seed: SEED });
    const foreman = observation.readiness.crew.find(
      (member) => member.workerId === foremanId,
    );
    expect(foreman?.timeOffDays).toBe(2);
    expect(foreman?.available).toBe(false);
  });

  test('a rested, healthy foreman reports available true', () => {
    const { state: staffed, foremanId } = foremanStaffed();
    const observation = buildObservation(staffed, { seed: SEED });
    const foreman = observation.readiness.crew.find(
      (member) => member.workerId === foremanId,
    );
    expect(foreman?.timeOffDays).toBe(0);
    expect(foreman?.available).toBe(true);
  });
});
