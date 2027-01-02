/** Acceptance regressions for the foreman entity-readiness fixes (FW-01..FW-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { delegateWorkOrder } from '../../../src/farmbench/engine/delegation.ts';
import {
  FATIGUE_RECOVERY_PER_NIGHT,
  failedReviewWithholdingCents,
  settleWorkerPay,
  updateWorkerDay,
  type WorkerState,
  workerAvailable,
} from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  assertNavBreakdownReconciles,
  computeDetailedNav,
  scoreFarmRun,
} from '../../../src/farmbench/engine/scoring.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { advanceWorkerPerformanceNight } from '../../../src/farmbench/engine/worker-performance.ts';
import {
  attemptCertification,
  CERT_EXAM_COST_CENTS,
} from '../../../src/farmbench/engine/workforce.ts';
import {
  availableToolsForState,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const SEED = 'workers-foreman';
const EXAM_SEED = 'fw03';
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
  certifications: readonly string[] = [],
): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role,
    skill: 1,
    certifications: [...certifications],
  });
  expect(result.code).toBe('OK');
  const hired = result.state;
  return {
    ...hired,
    workerSeams: (hired.workerSeams ?? []).map((seam) =>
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

function workerOf(state: FarmState, workerId: string): WorkerState {
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === workerId,
  );
  if (worker === undefined) throw new Error(`missing worker ${workerId}`);
  return worker;
}

function lifecycleTask(
  id: string,
  overrides: Partial<TaskAssignmentState> = {},
): TaskAssignmentState {
  return {
    id,
    kind: 'water_round',
    workerId: 'W-F1',
    status: 'accepted',
    managerId: 'W-F1',
    yearIndex: 0,
    day: 1,
    hours: 4,
    ...overrides,
  };
}

function workOrder(overrides: Partial<WorkOrderState> = {}): WorkOrderState {
  return {
    id: 'WO-SPRAY',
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

describe('FW-01 allowlisted chores reach real engine seams', () => {
  test('water round stamps land-water and feeding assist updates the herd care ledger', () => {
    const hired = hire(base(), 'W-F1');
    const stockperson = invoke('manage_workforce', hired, {
      action: 'specialty',
      workerId: 'W-F1',
      specialty: 'stockperson',
    });
    expect(stockperson.code).toBe('OK');
    const watered = invoke('assign_task', stockperson.state, {
      kind: 'water_round',
      workerId: 'W-F1',
      targetId: 'F-001',
      hours: 1,
      instructionText: 'Run the water round on F-001 before noon today',
    });
    expect(watered.code).toBe('OK');
    expect(dataOf(watered)['wateredFieldId']).toBe('F-001');
    expect(watered.state.water?.irrigationEvents?.[0]?.fieldId).toBe('F-001');
    // A watering round is an oversight pass, not a pumped application: it must
    // not stamp the annual allocation reset marker (`normalizeWater` owns that).
    expect(watered.state.water?.lastIrrigationYearIndex).toBeUndefined();
    expect(watered.state.water?.lastIrrigationDay).toBeUndefined();

    const fed = invoke('assign_task', watered.state, {
      kind: 'feeding_assist',
      workerId: 'W-F1',
      targetId: 'H-001',
      hours: 1,
      instructionText: 'Assist with the morning feed ration for H-001 today',
    });
    expect(fed.code).toBe('OK');
    expect(dataOf(fed)['careTask']).toBe('feed');
    expect(
      fed.state.livestock[0]?.care?.recentTasks?.some(
        (entry) => entry.task === 'feed',
      ),
    ).toBe(true);
    assertStateInvariants(fed.state);
  });

  test('records filing still files a certification practice row', () => {
    const hired = hire(base(), 'W-F1');
    const application = {
      id: 'APP-1',
      certificationId: 'organic',
      status: 'applying' as const,
      startedAt: hired.clock,
      acres: 10,
      feeCents: 1000,
      recordCount: 0,
    };
    const withApp: FarmState = {
      ...hired,
      extendedSystems: {
        ...hired.extendedSystems,
        certifications: { applications: [application] },
      },
    };
    const filed = invoke('assign_task', withApp, {
      kind: 'records_filing',
      workerId: 'W-F1',
      targetId: 'APP-1',
      hours: 1,
      instructionText:
        'File the input receipts for the organic application today',
    });
    expect(filed.code).toBe('OK');
    expect(dataOf(filed)['filedApplicationId']).toBe('APP-1');
    expect(
      filed.state.extendedSystems?.certifications?.applications[0]?.recordCount,
    ).toBe(1);
  });

  test('a chore without a resolvable target is rejected without touching state', () => {
    const hired = hire(base(), 'W-F1');
    const rejected = invoke('assign_task', hired, {
      kind: 'water_round',
      workerId: 'W-F1',
      hours: 1,
      instructionText: 'Run the water round',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(dataOf(rejected)['field']).toBe('targetId');
    expect(rejected.state).toBe(hired);
    expect(rejected.state.taskAssignments).toBeUndefined();
    expect(rejected.state.water).toBeUndefined();
  });

  test('a foreman still cannot be handed a blocked chore', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    state = invoke('assign_report', state, {
      workerId: 'W-H',
      managerId: 'W-F1',
    }).state;
    const blocked = invoke('assign_task', state, {
      kind: 'spray_guard',
      workerId: 'W-H',
      managerId: 'W-F1',
      targetId: 'F-001',
      hours: 2,
      instructionText: 'Guard the spray pass on F-001 today',
    });
    expect(blocked.code).toBe('FOREMAN_NOT_AUTHORISED');
  });
});

describe('FW-02 review authority is granted by autonomy policy', () => {
  test('a foreman needs an explicit policy grant before reviewing', () => {
    const hired = hire(base(), 'W-F1');
    const state: FarmState = {
      ...hired,
      taskAssignments: [lifecycleTask('TASK-A')],
    };
    const denied = invoke('verify_task', state, {
      taskId: 'TASK-A',
      outcome: 'ok',
    });
    expect(denied.code).toBe('FOREMAN_NOT_AUTHORISED');
    expect(dataOf(denied)['enablingTool']).toBe('set_autonomy_policy');
    expect(dataOf(denied)['reviewerId']).toBe('W-F1');
    expect(denied.state.taskAssignments?.[0]?.status).toBe('accepted');

    const policy = invoke('set_autonomy_policy', state, {
      workerId: 'W-F1',
      reviewThreshold: 0.5,
      autoVerify: true,
    });
    expect(policy.code).toBe('OK');
    expect(
      invoke('get_worker_performance', policy.state, { workerId: 'W-F1' }).data,
    ).toMatchObject({ reviewThreshold: 0.5, autoVerify: true });

    const reviewed = invoke('verify_task', policy.state, {
      taskId: 'TASK-A',
      outcome: 'ok',
    });
    expect(reviewed.code).toBe('OK');
    expect(reviewed.state.taskAssignments?.[0]?.reviewState).toBe(
      'reviewed_ok',
    );
  });

  test('set_autonomy_policy is only advertised once a foreman is employed (LCF-08)', () => {
    const fresh = base();
    const advertised = (state: FarmState) =>
      availableToolsForState(state, 'morning').some(
        (tool) => tool.name === 'set_autonomy_policy',
      );
    expect(advertised(fresh)).toBe(false);
    const handState: FarmState = {
      ...fresh,
      labour: {
        workers: [
          {
            id: 'W-H8',
            role: 'operator',
            skill: 1,
            hourlyWageCents: 2000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    expect(advertised(handState)).toBe(false);
    const promoted = invoke('promote_worker', handState, { workerId: 'W-H8' });
    expect(promoted.code).toBe('OK');
    expect(advertised(promoted.state)).toBe(true);
    const policy = invoke('set_autonomy_policy', promoted.state, {
      workerId: 'W-H8',
      reviewThreshold: 0.4,
      autoVerify: true,
    });
    expect(policy.code).toBe('OK');
  });

  test('the owner remains an unconditional reviewer and a hand is not one', () => {
    const hired = hire(base(), 'W-F1');
    const state: FarmState = {
      ...hired,
      taskAssignments: [lifecycleTask('TASK-A')],
    };
    const owner = invoke('verify_task', state, {
      taskId: 'TASK-A',
      outcome: 'ok',
      reviewerId: 'W-owner',
    });
    expect(owner.code).toBe('OK');

    const handState = hire(state, 'W-H', 'operator');
    const hand = invoke('verify_task', handState, {
      taskId: 'TASK-A',
      outcome: 'ok',
      reviewerId: 'W-H',
    });
    expect(hand.code).toBe('MANAGER_NOT_FOREMAN');
  });

  test('a bad review withholds pay and a later good review releases it', () => {
    const hired = hire(base(), 'W-F1');
    const state: FarmState = {
      ...hired,
      taskAssignments: [lifecycleTask('TASK-BAD')],
    };
    const policy = invoke('set_autonomy_policy', state, {
      workerId: 'W-F1',
      reviewThreshold: 0.5,
      autoVerify: true,
    }).state;
    const bad = invoke('verify_task', policy, {
      taskId: 'TASK-BAD',
      outcome: 'bad',
    });
    expect(bad.code).toBe('OK');
    const badWorker = bad.state.labour?.workers.find(
      (worker) => worker.id === 'W-F1',
    );
    expect(badWorker?.reviewState).toBe('reviewed_bad');
    expect(
      settleWorkerPay(
        workerOf(
          withWorker(bad.state, 'W-F1', { payAccruedCents: 10_000 }),
          'W-F1',
        ),
      ).withheldCents,
    ).toBe(10_000);

    const goodState: FarmState = {
      ...policy,
      taskAssignments: [lifecycleTask('TASK-GOOD')],
    };
    const good = invoke('verify_task', goodState, {
      taskId: 'TASK-GOOD',
      outcome: 'ok',
    });
    expect(good.code).toBe('OK');
    expect(
      settleWorkerPay(
        workerOf(
          withWorker(good.state, 'W-F1', { payAccruedCents: 10_000 }),
          'W-F1',
        ),
      ).amountCents,
    ).toBe(10_000);
  });
});

describe('FW-03 credentials must be earned through the paid exam', () => {
  test('hire_worker rejects caller-supplied exam credentials', () => {
    const hired = invoke('hire_worker', base(), {
      workerId: 'W-CHEAT',
      role: 'operator',
      skill: 1,
      certifications: ['sprayer_applicator', 'wps_handler'],
    });
    expect(hired.code).toBe('VALIDATION_ERROR');
    expect(dataOf(hired)['field']).toBe('certifications');
    expect(dataOf(hired)['enablingTool']).toBe('manage_workforce');
    expect(hired.state.labour).toBeUndefined();
  });

  test('a paid seeded exam grants the spray credential and permits a spray order', () => {
    const state = hire(base(), 'W-H', 'operator');
    const solvent: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 10_000_000 },
    };
    const sprayer = attemptCertification(
      solvent,
      'W-H',
      'sprayer_applicator',
      solvent.clock,
      EXAM_SEED,
    );
    expect(sprayer.ok).toBe(true);
    expect(sprayer.data).toMatchObject({ costCents: CERT_EXAM_COST_CENTS });
    const wps = attemptCertification(
      sprayer.state,
      'W-H',
      'wps_handler',
      solvent.clock,
      EXAM_SEED,
    );
    expect(wps.ok).toBe(true);
    const hand = wps.state.labour?.workers.find((entry) => entry.id === 'W-H');
    expect(hand?.certifications).toContain('sprayer_applicator');
    expect(hand?.certifications).toContain('wps_handler');
    expect(operatorQualifiedForOperation(wps.state, 'W-H', 'spray')).toBe(true);
    expect(
      wps.state.ledger.postings.some((posting) =>
        posting.entries.some(
          (entry) =>
            entry.accountId === 'professional_fees' &&
            entry.amountCents === CERT_EXAM_COST_CENTS,
        ),
      ),
    ).toBe(true);
  });
});

describe('FW-04 scheduler enforces the foreman operation blocklist', () => {
  test('a qualified hand can be bound to spray but a foreman cannot', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    const certified = withWorker(state, 'W-H', {
      certifications: ['sprayer_applicator', 'wps_handler'],
    });
    expect(operatorQualifiedForOperation(certified, 'W-H', 'spray')).toBe(true);
    const certifiedForeman = withWorker(certified, 'W-F1', {
      certifications: ['sprayer_applicator', 'wps_handler'],
    });
    expect(
      operatorQualifiedForOperation(certifiedForeman, 'W-F1', 'spray'),
    ).toBe(false);
    expect(
      operatorQualifiedForOperation(certifiedForeman, 'W-F1', 'harvest'),
    ).toBe(false);
    const machineOperator = invoke('manage_workforce', certifiedForeman, {
      action: 'specialty',
      workerId: 'W-F1',
      specialty: 'machine_operator',
    });
    expect(machineOperator.code).toBe('OK');
    expect(
      operatorQualifiedForOperation(
        machineOperator.state,
        'W-F1',
        'irrigate_run',
      ),
    ).toBe(true);
  });

  test('a foreman-managed spray order is rejected and stays queued', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    state = invoke('assign_report', state, {
      workerId: 'W-H',
      managerId: 'W-F1',
    }).state;
    state = { ...state, workOrders: [workOrder()] };
    const rejected = invoke('delegate_work_order', state, {
      workOrderId: 'WO-SPRAY',
      workerId: 'W-H',
      managerId: 'W-F1',
    });
    expect(rejected.code).toBe('FOREMAN_NOT_AUTHORISED');
    expect(rejected.state.workOrders[0]?.status).toBe('queued');
    expect(rejected.state.workOrders[0]?.operatorId).toBeNull();
  });
});

describe('FW-05 observation discloses hidden delegation gates', () => {
  test('span, policy, allowlist, blocklist and skill floors are published', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    state = invoke('assign_report', state, {
      workerId: 'W-H',
      managerId: 'W-F1',
    }).state;
    state = invoke('set_autonomy_policy', state, {
      workerId: 'W-F1',
      reviewThreshold: 0.5,
      autoVerify: true,
    }).state;
    state = {
      ...state,
      taskAssignments: [
        lifecycleTask('TASK-CRIT', {
          kind: 'ditch_mowing',
          status: 'accepted' as const,
        }),
      ],
    };
    const observation = buildObservation(state, { seed: SEED });
    const foreman = observation.readiness.crew.find(
      (member) => member.workerId === 'W-F1',
    );
    expect(foreman).toMatchObject({
      spanUsed: 1,
      spanLimit: 5,
      reviewThreshold: 0.5,
      autoVerify: true,
    });
    expect(foreman?.directReports).toEqual(['W-H']);
    expect(observation.foremanBlockedOperations).toEqual(['spray', 'harvest']);
    expect(observation.foremanAllowlist).toContain('water_round');
    expect(observation.taskKindMinSkill?.['parts_run']).toBe(0.5);
    expect(observation.reviewBacklog?.taskIds).toContain('TASK-CRIT');
    expect(
      observation.alerts.some(
        (alert) =>
          alert.id === 'crew:review_backlog' &&
          alert.enablingTool === 'verify_task',
      ),
    ).toBe(true);
  });

  test('a farm with no foreman publishes neutral gates', () => {
    const observation = buildObservation(base(), { seed: SEED });
    expect(observation.readiness.crew).toEqual([]);
    expect(observation.foremanBlockedOperations).toEqual(['spray', 'harvest']);
    expect(observation.reviewBacklog).toBeUndefined();
    const performance = invoke('get_worker_performance', base(), {
      workerId: 'W-none',
    });
    expect(performance.code).toBe('UNKNOWN_WORKER');
    expect(dataOf(performance)).toMatchObject({ workerId: 'W-none' });
  });

  test('a foreman-only spray order surfaces a gate alert before rejection', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    state = invoke('assign_report', state, {
      workerId: 'W-H',
      managerId: 'W-F1',
    }).state;
    state = {
      ...state,
      workOrders: [workOrder({ operatorId: 'W-H' })],
    };
    const observation = buildObservation(state, { seed: SEED });
    expect(
      observation.alerts.some(
        (alert) => alert.id === 'crew:foreman_blocked_order',
      ),
    ).toBe(true);
  });
});

describe('FW-06 supervision requires a rested manager', () => {
  test('a rested foreman accepts a report and an exhausted one is rejected', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    const rested = invoke('assign_report', state, {
      workerId: 'W-H',
      managerId: 'W-F1',
    });
    expect(rested.code).toBe('OK');

    const exhausted = withWorker(state, 'W-F1', { fatigue: 90 });
    const rejected = invoke('assign_report', exhausted, {
      workerId: 'W-H',
      managerId: 'W-F1',
    });
    expect(rejected.code).toBe('MANAGER_EXHAUSTED');
    expect(dataOf(rejected)['enablingTool']).toBe('set_worker_schedule');
    expect(rejected.state).toBe(exhausted);

    const injured = withWorker(state, 'W-F1', {
      injury: { kind: 'sprain', severity: 'minor', daysRemaining: 2 },
    });
    expect(
      invoke('assign_report', injured, {
        workerId: 'W-H',
        managerId: 'W-F1',
      }).code,
    ).toBe('MANAGER_EXHAUSTED');
  });

  test('an exhausted foreman cannot review and a sixth report does not persist', () => {
    const hired = hire(base(), 'W-F1');
    const state: FarmState = {
      ...hired,
      taskAssignments: [lifecycleTask('TASK-A')],
    };
    const exhausted = withWorker(state, 'W-F1', { fatigue: 90 });
    const policy = invoke('set_autonomy_policy', exhausted, {
      workerId: 'W-F1',
      reviewThreshold: 0.5,
      autoVerify: true,
    });
    expect(policy.code).toBe('OK');
    const review = invoke('verify_task', policy.state, {
      taskId: 'TASK-A',
      outcome: 'ok',
    });
    expect(review.code).toBe('MANAGER_EXHAUSTED');
    expect(dataOf(review)['enablingTool']).toBe('set_worker_schedule');

    let full = hire(hired, 'W-H1', 'operator');
    for (let index = 2; index <= 6; index += 1) {
      full = hire(full, `W-H${index}`, 'operator');
    }
    const seams = ['W-H1', 'W-H2', 'W-H3', 'W-H4', 'W-H5'].map((workerId) => ({
      workerId,
      managerId: 'W-F1',
    }));
    full = { ...full, workerSeams: seams };
    const sixth = invoke('assign_report', full, {
      workerId: 'W-H6',
      managerId: 'W-F1',
    });
    expect(sixth.code).toBe('SPAN_EXCEEDED');
    expect(
      sixth.state.workerSeams?.some((seam) => seam.workerId === 'W-H6'),
    ).toBe(false);
  });
});

describe('ill workers can be replaced on queued work', () => {
  // @lat: [[unit-engine#Engine unit tests#worker illness and reassignment#Queued work can be reassigned to a healthy hand]]
  test('illness blocks an assignment but another qualified hand can take it', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    state = withWorker(state, 'W-F1', {
      illness: { daysRemaining: 3 },
    });
    state = {
      ...state,
      workerSeams: [{ workerId: 'W-H', spendLimitCents: 10_000_000 }],
      workOrders: [workOrder()],
    };

    const unavailable = delegateWorkOrder(state, 'WO-SPRAY', 'W-F1');
    expect(unavailable).toMatchObject({
      ok: false,
      code: 'OPERATOR_EXHAUSTED',
    });

    const alreadyBound = {
      ...state,
      workOrders: [{ ...workOrder(), operatorId: 'W-F1' }],
    };
    const sameOperator = delegateWorkOrder(alreadyBound, 'WO-SPRAY', 'W-F1');
    expect(sameOperator).toMatchObject({
      ok: false,
      code: 'OPERATOR_EXHAUSTED',
    });

    const reassigned = delegateWorkOrder(state, 'WO-SPRAY', 'W-H');
    expect(reassigned.ok).toBe(true);
    if (reassigned.ok) {
      expect(reassigned.state.workOrders[0]?.operatorId).toBe('W-H');
    }
  });

  test('illness guidance points at reassignment rather than fatigue rest', () => {
    let state = hire(base(), 'W-F1');
    state = hire(state, 'W-H', 'operator');
    state = withWorker(state, 'W-F1', {
      illness: { daysRemaining: 3 },
    });
    state = {
      ...state,
      workerSeams: [{ workerId: 'W-H', spendLimitCents: 10_000_000 }],
      workOrders: [workOrder()],
    };

    const refused = invoke('delegate_work_order', state, {
      workOrderId: 'WO-SPRAY',
      workerId: 'W-F1',
    });
    expect(refused.code).toBe('OPERATOR_EXHAUSTED');
    expect(refused.state).toBe(state);
    const refusal = dataOf(refused);
    expect(refusal['reason']).toContain('worker is ill');
    expect(refusal['reason']).toContain('reassign');
    expect(refusal['enablingTool']).toBe('delegate_work_order');
    expect(noticeEnablingTool('WORKER_ILLNESS')).toBe('delegate_work_order');

    const rested = invoke('rest_worker', state, { workerId: 'W-F1' });
    expect(rested.code).toBe('OK');
    expect(
      rested.state.labour?.workers.find((worker) => worker.id === 'W-F1')
        ?.illness,
    ).toEqual({ daysRemaining: 3 });
  });
});

describe('FW-07 hired workers recover fatigue at Night', () => {
  test('idle nights shed fatigue while worked hours still accrue it', () => {
    const hired = withWorker(hire(base(), 'W-F1'), 'W-F1', { fatigue: 95 });
    const labor = createLaborSystem();
    let state: FarmState = {
      ...hired,
      clock: { ...hired.clock, phase: 'night' },
    };
    state = labor.run(state, { completedClock: state.clock, seed: SEED });
    expect(state.labour?.workers[0]?.fatigue).toBe(
      95 - FATIGUE_RECOVERY_PER_NIGHT,
    );
    state = labor.run(state, { completedClock: state.clock, seed: SEED });
    expect(state.labour?.workers[0]?.fatigue).toBeLessThan(90);
    expect(workerAvailable(workerOf(state, 'W-F1'), 8)).toBe(true);

    const worked = updateWorkerDay(
      { ...workerOf(hired, 'W-F1'), fatigue: 0 },
      { hoursWorked: 10, overtimeAllowed: true, overtimeMultiplier: 1.5 },
    );
    expect(worked.fatigue).toBe(10);
    expect(
      updateWorkerDay(
        { ...workerOf(hired, 'W-F1'), fatigue: 99 },
        { hoursWorked: 10, overtimeAllowed: true, overtimeMultiplier: 1.5 },
      ).fatigue,
    ).toBe(100);
  });

  test('recovery never drives fatigue below zero', () => {
    const rested = withWorker(hire(base(), 'W-F1'), 'W-F1', { fatigue: 1 });
    const labor = createLaborSystem();
    const state: FarmState = {
      ...rested,
      clock: { ...rested.clock, phase: 'night' },
    };
    const next = labor.run(state, { completedClock: state.clock, seed: SEED });
    expect(next.labour?.workers[0]?.fatigue).toBe(0);
  });
});

describe('FW-08 unpaid wages are a NAV liability', () => {
  test('an unpaid wage bill lowers NAV and paying it leaves NAV unchanged', () => {
    const solvent: FarmState = {
      ...base(),
      finance: { ...base().finance, cashCents: 10_000_000 },
    };
    const unpaid: FarmState = {
      ...solvent,
      labour: { workers: [], wagesPayableCents: 10_000 },
    };
    expect(
      computeDetailedNav(unpaid, solvent).total -
        computeDetailedNav(solvent, solvent).total,
    ).toBe(-10_000);
    expect(computeDetailedNav(unpaid, solvent).obligations).toBe(
      computeDetailedNav(solvent, solvent).obligations + 10_000,
    );

    const paid = invoke('pay_payroll', unpaid, { amountCents: 10_000 });
    expect(paid.code).toBe('OK');
    expect(paid.state.labour?.wagesPayableCents).toBe(0);
    expect(
      computeDetailedNav(paid.state, solvent).total -
        computeDetailedNav(unpaid, solvent).total,
    ).toBe(0);
  });

  test('both NAV bases include wages and the breakdown reconciles', () => {
    const opening = base();
    const terminal: FarmState = {
      ...opening,
      labour: { workers: [], wagesPayableCents: 10_000 },
    };
    const score = scoreFarmRun(opening, terminal, 'completed');
    expect(score.openingBases?.holding.total).toBe(
      computeDetailedNav(opening, opening).total,
    );
    expect(score.terminalBases?.holding.total).toBe(
      computeDetailedNav(terminal, opening).total,
    );
    const detailed = computeDetailedNav(terminal, opening);
    expect(() => assertNavBreakdownReconciles(detailed)).not.toThrow();
  });
});

describe('FW-09 worker review state has one writer and one reader', () => {
  test('task-derived withholding prices hours × wage with one notice', () => {
    const hired = hire(base(), 'W-F1');
    const worker = workerOf(hired, 'W-F1');
    const failed: FarmState = {
      ...hired,
      taskAssignments: [
        lifecycleTask('TASK-FAILED', {
          status: 'failed' as const,
          hours: 4,
          reviewState: 'reviewed_bad' as const,
        }),
      ],
    };
    const withheld = failedReviewWithholdingCents(failed, worker);
    expect(withheld).toBe(4 * worker.hourlyWageCents);
    const settled = settleWorkerPay(
      workerOf(withWorker(failed, 'W-F1', { payAccruedCents: 20_000 }), 'W-F1'),
      withheld,
    );
    expect(settled.withheldCents).toBe(withheld);
    expect(settled.notice?.code).toBe('CRITICAL_TASK_REVIEW_FAILED');
    expect(
      [settled.notice].filter((notice) => notice !== undefined).length,
    ).toBe(1);
  });

  test('verifyTask stamps the worker seam that settlement reads', () => {
    const hired = hire(base(), 'W-F1');
    const state: FarmState = {
      ...hired,
      taskAssignments: [lifecycleTask('TASK-STAMP')],
    };
    const policy = invoke('set_autonomy_policy', state, {
      workerId: 'W-F1',
      reviewThreshold: 0.5,
      autoVerify: true,
    }).state;
    const reviewed = invoke('verify_task', policy, {
      taskId: 'TASK-STAMP',
      outcome: 'bad',
    });
    const stamped = reviewed.state.labour?.workers.find(
      (worker) => worker.id === 'W-F1',
    );
    expect(stamped?.reviewState).toBe('reviewed_bad');
    expect(
      settleWorkerPay(
        workerOf(
          withWorker(reviewed.state, 'W-F1', { payAccruedCents: 5_000 }),
          'W-F1',
        ),
      ).withheldCents,
    ).toBe(5_000);
    advanceWorkerPerformanceNight(reviewed.state);
  });
});
