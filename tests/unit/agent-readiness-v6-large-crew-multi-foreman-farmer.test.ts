/** Agent-readiness v6 large-crew multi-foreman regressions (CRE6-01..CRE6-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  advanceDelegationNight,
  delegateWorkOrder,
  delegationPolicyObservations,
  ORG_OWNER_ID,
  refuseTask,
  reinstructTask,
  verifyTask,
} from '../../src/farmbench/engine/delegation.ts';
import type { WorkerState } from '../../src/farmbench/engine/labor.ts';
import { advanceLabourComplianceNight } from '../../src/farmbench/engine/labour-compliance.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { TaskAssignmentState } from '../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { retireSettledTaskAssignments } from '../../src/farmbench/engine/task-assignments.ts';
import {
  DELEGATION_QUALITY_WINDOW,
  delegationQuality,
} from '../../src/farmbench/engine/worker-performance.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function worker(id: string, overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id,
    role: 'field',
    skill: 1,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    timeOffDays: 0,
    morale: 75,
    certifications: ['equipment_training'],
    ...overrides,
  };
}

function task(
  id: string,
  overrides: Partial<TaskAssignmentState> = {},
): TaskAssignmentState {
  return {
    id,
    kind: 'night_check',
    workerId: 'W-H',
    managerId: ORG_OWNER_ID,
    yearIndex: 0,
    day: 1,
    status: 'accepted',
    hours: 2,
    ...overrides,
  };
}

function weedOrder(overrides: Partial<WorkOrderState> = {}): WorkOrderState {
  return {
    ...createWorkOrder({
      id: 'WO-WEED',
      operation: 'weed',
      fieldId: 'F-001',
      acres: 10,
      plan: planOperation(
        { acres: 10, widthM: 100, lengthM: 400 },
        { implementWidthM: 3, speedKmh: 8, baseEfficiency: 0.8 },
      ),
      createdTick: 0,
    }),
    ...overrides,
  };
}

function crewState(
  workers: readonly WorkerState[] = [worker('W-H')],
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day: 2 },
    labour: { workers, wagesPayableCents: 0 },
    workerSeams: workers.map((hand) => ({
      workerId: hand.id,
      managerId: ORG_OWNER_ID,
    })),
  };
}

describe('CRE6-01 a refused critical task is held through Night', () => {
  test('refusal holds, re-instruction recovers, and review settles', () => {
    const base = crewState();
    const state: FarmState = { ...base, taskAssignments: [task('TASK-1')] };
    const refused = refuseTask(state, 'TASK-1', 'unsecured gate is unsafe');
    expect(refused.taskAssignments?.[0]?.status).toBe('refused');
    const night = advanceDelegationNight(refused);
    const held = night.taskAssignments?.[0];
    expect(held?.status).toBe('refused');
    expect(held?.refusalReason).toBe('unsecured gate is unsafe');
    const seam = night.workerSeams?.find((entry) => entry.workerId === 'W-H');
    expect(seam?.incidentCount ?? 0).toBe(0);
    expect(seam?.performanceScore).toBeUndefined();

    const reinstated = reinstructTask(
      night,
      'TASK-1',
      'Patrol the east fence only after the gate is secured, stop at dusk',
      ORG_OWNER_ID,
    );
    expect(reinstated.ok).toBe(true);
    if (!reinstated.ok) return;
    expect(reinstated.state.taskAssignments?.[0]?.status).toBe('accepted');
    const reviewed = verifyTask(reinstated.state, 'TASK-1', 'ok', ORG_OWNER_ID);
    expect(reviewed.ok).toBe(true);
    if (!reviewed.ok) return;
    expect(reviewed.state.taskAssignments?.[0]?.status).toBe('verified');
  });

  test('overdue accepted critical fails closed; refused non-critical holds', () => {
    const base = crewState();
    const accepted: FarmState = {
      ...base,
      taskAssignments: [task('TASK-C')],
    };
    const failed = advanceDelegationNight(accepted);
    expect(failed.taskAssignments?.[0]?.status).toBe('failed');

    const refusedNonCritical: FarmState = {
      ...base,
      taskAssignments: [task('TASK-N', { kind: 'water_round' })],
    };
    const stillRefused = advanceDelegationNight(
      refuseTask(refusedNonCritical, 'TASK-N', 'unsafe water access'),
    );
    expect(stillRefused.taskAssignments?.[0]?.status).toBe('refused');
  });

  test('a held refusal is not projected as a Night fail-closed case', () => {
    const base = crewState([worker('W-F', { role: 'foreman' }), worker('W-H')]);
    const state: FarmState = {
      ...base,
      workerSeams: [
        { workerId: 'W-F', autoVerify: true, reviewThreshold: 0.4 },
        { workerId: 'W-H', managerId: 'W-F' },
      ],
      taskAssignments: [task('TASK-R', { managerId: 'W-F' })],
    };
    const refused = refuseTask(state, 'TASK-R', 'unsafe');
    const projected = delegationPolicyObservations(refused);
    expect(projected[0]).toMatchObject({
      pendingCritical: 0,
      projectedFailsClosed: 0,
    });
  });
});

describe('CRE6-03 a foreman must be available to delegate', () => {
  test('delegate_work_order rejects an exhausted foreman and allows the owner', () => {
    const foreman = worker('W-F', { role: 'foreman' });
    const hand = worker('W-H');
    const base = crewState([foreman, hand]);
    const state: FarmState = {
      ...base,
      workerSeams: [
        { workerId: 'W-F', spendLimitCents: 10_000_000 },
        { workerId: 'W-H', managerId: 'W-F', spendLimitCents: 10_000_000 },
      ],
      workOrders: [weedOrder()],
    };
    const rested = delegateWorkOrder(state, 'WO-WEED', 'W-H', 'W-F');
    expect(rested.ok).toBe(true);
    if (rested.ok) {
      expect(rested.state.workOrders[0]?.operatorId).toBe('W-H');
    }

    const exhausted: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: [worker('W-F', { role: 'foreman', fatigue: 90 }), hand],
      },
    };
    const rejected = delegateWorkOrder(exhausted, 'WO-WEED', 'W-H', 'W-F');
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.code).toBe('MANAGER_EXHAUSTED');
    }

    const ownerPath = delegateWorkOrder(exhausted, 'WO-WEED', 'W-H');
    expect(ownerPath.ok).toBe(true);
  });

  test('assign_task rejects a chore issued by an exhausted foreman', () => {
    const foreman = worker('W-F', { role: 'foreman', fatigue: 90 });
    const hand = worker('W-H');
    const state = crewState([foreman, hand]);
    const result = tool('assign_task').invoke(state, {
      kind: 'fence_patrol',
      workerId: 'W-H',
      managerId: 'W-F',
      instructionText: 'Patrol the north fence on F-001 and report gaps',
      targetId: 'F-001',
    });
    expect(result.code).toBe('MANAGER_EXHAUSTED');
    expect(result.data).toMatchObject({
      managerId: 'W-F',
      enablingTool: 'set_worker_schedule',
    });
    expect(result.state).toBe(state);
  });
});

describe('CRE6-04 paused orders advertise resume_work_order', () => {
  test('a paused order names resume_work_order; terminal orders do not', () => {
    const base = crewState();
    const state: FarmState = {
      ...base,
      workerSeams: [{ workerId: 'W-H', spendLimitCents: 10_000_000 }],
      workOrders: [weedOrder({ status: 'paused_operator' })],
    };
    const paused = tool('delegate_work_order').invoke(state, {
      workOrderId: 'WO-WEED',
      workerId: 'W-H',
    });
    expect(paused.code).toBe('WORK_ORDER_NOT_QUEUED');
    expect(paused.data).toMatchObject({
      enablingTool: 'resume_work_order',
      orderStatus: 'paused_operator',
    });
    expect((paused.data as { message?: string }).message).toContain('W-H');
    expect(paused.state).toBe(state);

    const completeState: FarmState = {
      ...state,
      workOrders: [weedOrder({ status: 'complete' })],
    };
    const complete = tool('delegate_work_order').invoke(completeState, {
      workOrderId: 'WO-WEED',
      workerId: 'W-H',
    });
    expect(complete.code).toBe('WORK_ORDER_NOT_QUEUED');
    expect(complete.state).toBe(completeState);
    expect(complete.data).not.toHaveProperty('enablingTool');
  });

  test('a queued order delegates cleanly', () => {
    const base = crewState();
    const state: FarmState = {
      ...base,
      workerSeams: [{ workerId: 'W-H', spendLimitCents: 10_000_000 }],
      workOrders: [weedOrder()],
    };
    const result = tool('delegate_work_order').invoke(state, {
      workOrderId: 'WO-WEED',
      workerId: 'W-H',
    });
    expect(result.code).toBe('OK');
    expect(result.state.workOrders[0]?.operatorId).toBe('W-H');
  });
});

describe('CRE6-06 get_worker_performance rejects unknown workers', () => {
  test('unknown id returns UNKNOWN_WORKER and leaves state untouched', () => {
    const state = crewState();
    const result = tool('get_worker_performance').invoke(state, {
      workerId: 'W-nope',
    });
    expect(result.code).toBe('UNKNOWN_WORKER');
    expect(result.data).toMatchObject({ workerId: 'W-nope' });
    expect(result.state).toBe(state);
  });

  test('known worker still returns the full report', () => {
    const state = crewState();
    const result = tool('get_worker_performance').invoke(state, {
      workerId: 'W-H',
    });
    expect(result.code).toBe('OK');
    expect(result.data).toHaveProperty('performance');
    expect(result.data).toHaveProperty('delegationQuality');
  });
});

describe('CRE6-07 delegationQuality uses a bounded recent window', () => {
  test('retiring older settled tickets does not move the metric', () => {
    const base = crewState();
    const bad: TaskAssignmentState[] = Array.from({ length: 60 }, (_, index) =>
      task(`TASK-OLD-${index}`, {
        status: 'verified',
        reviewState: 'reviewed_bad',
      }),
    );
    const good: TaskAssignmentState[] = Array.from({ length: 60 }, (_, index) =>
      task(`TASK-NEW-${index}`, {
        status: 'verified',
        reviewState: 'reviewed_ok',
      }),
    );
    const full: FarmState = { ...base, taskAssignments: [...bad, ...good] };
    expect(delegationQuality(full)).toBe(1);
    const retired = retireSettledTaskAssignments(full);
    expect(retired.taskAssignments?.length ?? 0).toBeLessThan(
      full.taskAssignments?.length ?? 0,
    );
    expect(delegationQuality(retired)).toBe(1);
  });

  test('one reviewed-bad ticket lowers the metric and empty stays neutral', () => {
    const base = crewState();
    expect(delegationQuality(base)).toBe(0.5);
    const mixed: FarmState = {
      ...base,
      taskAssignments: [
        ...Array.from({ length: DELEGATION_QUALITY_WINDOW - 1 }, (_, index) =>
          task(`TASK-OK-${index}`, {
            status: 'verified',
            reviewState: 'reviewed_ok',
          }),
        ),
        task('TASK-BAD', {
          status: 'verified',
          reviewState: 'reviewed_bad',
        }),
      ],
    };
    expect(delegationQuality(mixed)).toBeLessThan(1);
  });
});

describe('CRE6-02 labour filing enforcement is not gated on the compliance seam', () => {
  test('unfiled obligations charge to the published cap with a notice', () => {
    const base = buildStartingState(catalog);
    const day130: FarmState = {
      ...base,
      clock: clockAtTick((0 * 365 + 130 - 1) * 4 + 3),
    };
    expect(day130.extendedSystems?.labourCompliance).toBeUndefined();
    const night = advanceLabourComplianceNight(day130);
    expect(accountBalanceCents(night.ledger, 'fines')).toBe(125_000);
    const status = tool('get_labour_compliance_status').invoke(night, {});
    expect(
      (status.data as { chargedUnfiledPenaltyCents: number })
        .chargedUnfiledPenaltyCents,
    ).toBe(125_000);
    expect(
      night.notices.some(
        (notice) =>
          notice.code === 'LABOUR_FILING_OVERDUE' &&
          notice.enablingTool === 'file_labour_compliance',
      ),
    ).toBe(true);
  });

  test('a later late filing only bills the unbilled remainder under the cap', () => {
    const base = buildStartingState(catalog);
    const day70: FarmState = {
      ...base,
      clock: clockAtTick((0 * 365 + 70 - 1) * 4 + 3),
    };
    const night = advanceLabourComplianceNight(day70);
    expect(accountBalanceCents(night.ledger, 'fines')).toBe(15_000);
    const filed = tool('file_labour_compliance').invoke(night, {
      filing_id: 'minimum_wage_report',
    });
    expect(filed.code).toBe('OK');
    expect(filed.data).toMatchObject({
      penaltyCents: 0,
      priorChargedCents: 15_000,
    });
    const next = advanceLabourComplianceNight({
      ...filed.state,
      clock: clockAtTick((0 * 365 + 71 - 1) * 4 + 3),
    });
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(15_000);
  });
});
