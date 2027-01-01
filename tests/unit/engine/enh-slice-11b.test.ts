/** Slice-11b batch fixes: labour compliance, delegation and bee-chore regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceDelegationNight,
  ORG_OWNER_ID,
  verifyTask,
} from '../../../src/farmbench/engine/delegation.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { beeChoreWorkerAvailable } from '../../../src/farmbench/engine/labor-system.ts';
import {
  advanceLabourComplianceNight,
  buyPPE,
  MAX_PPE_LINES,
  type PPEStock,
  ppeHazardFactor,
} from '../../../src/farmbench/engine/labour-compliance.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { planChore } from '../../../src/farmbench/engine/task-assignments.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-11b]]
const SEED = 'enh-slice-11b';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function worker(id: string, patch: Partial<WorkerState> = {}): WorkerState {
  return {
    id,
    role: 'field',
    skill: 1,
    hourlyWageCents: 1_500,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    morale: 75,
    ...patch,
  };
}

function withCrew(
  state: FarmState,
  workers: readonly WorkerState[],
): FarmState {
  return { ...state, labour: { workers, wagesPayableCents: 0 } };
}

function withPpe(state: FarmState, ppe: readonly PPEStock[]): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: { filings: [], ppe: [...ppe] },
    },
  };
}

describe('milking chore tickets', () => {
  test('assigning milking is refused in favour of the parlor collect path', () => {
    const state = withCrew(base(), [worker('W-MILK')]);
    const result = planChore({
      state,
      worker: worker('W-MILK'),
      kind: 'milking',
      targetId: 'H-001',
      instructionText: 'Milk the dairy herd at the parlor this evening',
      seed: SEED,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('USE_MANAGE_LIVESTOCK');
      expect(result.data['enablingTool']).toBe('manage_livestock');
    }
  });

  test('an ordinary chore for the same hand still plans', () => {
    const state = withCrew(base(), [worker('W-MILK')]);
    const result = planChore({
      state,
      worker: worker('W-MILK'),
      kind: 'records_filing',
      targetId: 'F-001',
      instructionText: 'File the F-001 delivery tickets in the office cabinet',
      seed: SEED,
    });
    expect(result.ok).toBe(true);
  });
});

function delegationTask(): TaskAssignmentState {
  return {
    id: 'TASK-NIGHT',
    kind: 'ditch_mowing',
    workerId: 'W-HAND',
    managerId: 'W-FRM',
    yearIndex: 0,
    day: 1,
    status: 'accepted',
  };
}

function nightState(foremanEmployed: boolean): FarmState {
  const state = withCrew(base(), [
    worker('W-HAND'),
    worker('W-FRM', { role: 'foreman', employed: foremanEmployed }),
  ]);
  return {
    ...state,
    clock: { ...state.clock, day: 2 },
    taskAssignments: [delegationTask()],
    workerSeams: [
      {
        workerId: 'W-FRM',
        autoVerify: true,
        reviewThreshold: 0,
        performanceScore: 0.95,
      },
      { workerId: 'W-HAND', managerId: 'W-FRM' },
    ],
  };
}

describe('Night auto-verification authority', () => {
  test('a live, available foreman with a policy still auto-verifies', () => {
    const next = advanceDelegationNight(nightState(true), SEED);
    expect(next.taskAssignments?.[0]?.status).toBe('verified');
    expect(next.taskAssignments?.[0]?.reviewState).toBe('reviewed_ok');
  });

  test('a resigned foreman policy no longer verifies critical work', () => {
    const next = advanceDelegationNight(nightState(false), SEED);
    expect(next.taskAssignments?.[0]?.status).toBe('failed');
    expect(next.taskAssignments?.[0]?.reviewState).toBeUndefined();
  });
});

function haulOrder(id: string, operatorId: string): WorkOrderState {
  return createWorkOrder({
    id,
    operation: 'haul',
    fieldId: 'F-001',
    acres: 10,
    plan: planOperation(
      { acres: 10, widthM: 100, lengthM: 400 },
      { implementWidthM: 3, speedKmh: 8, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
    operatorId,
  });
}

function haulReviewState(): FarmState {
  const state = withCrew(base(), [
    worker('W-HAUL'),
    worker('W-FM1', { role: 'foreman' }),
    worker('W-FM2', { role: 'foreman' }),
  ]);
  return {
    ...state,
    workOrders: [haulOrder('WO-HAUL', 'W-HAUL')],
    workerSeams: [
      { workerId: 'W-HAUL', managerId: 'W-FM1' },
      { workerId: 'W-FM1', autoVerify: true },
      { workerId: 'W-FM2', autoVerify: true },
    ],
  };
}

describe('haul review authority', () => {
  test('a foreman outside the operator chain cannot stamp the review', () => {
    const result = verifyTask(haulReviewState(), 'WO-HAUL', 'ok', 'W-FM2');
    expect(result).toMatchObject({ ok: false, code: 'NOT_TASK_MANAGER' });
  });

  test('the operator manager and the owner still review the haul', () => {
    const byManager = verifyTask(haulReviewState(), 'WO-HAUL', 'ok', 'W-FM1');
    expect(byManager.ok).toBe(true);
    const byOwner = verifyTask(
      haulReviewState(),
      'WO-HAUL',
      'bad',
      ORG_OWNER_ID,
    );
    expect(byOwner.ok).toBe(true);
    if (byOwner.ok) {
      const seam = byOwner.state.workerSeams?.find(
        (entry) => entry.workerId === 'W-HAUL',
      );
      expect(seam?.haulReview).toMatchObject({
        orderId: 'WO-HAUL',
        outcome: 'bad',
        reviewerId: ORG_OWNER_ID,
      });
    }
  });

  test('a foreman haul review obeys the configured reviewThreshold (LCF-06)', () => {
    const lowPerformance: FarmState = {
      ...haulReviewState(),
      workerSeams: [
        { workerId: 'W-HAUL', managerId: 'W-FM1', performanceScore: 0.5 },
        { workerId: 'W-FM1', autoVerify: true, reviewThreshold: 0.95 },
      ],
    };
    const blocked = verifyTask(lowPerformance, 'WO-HAUL', 'ok', 'W-FM1');
    expect(blocked).toMatchObject({
      ok: false,
      code: 'AUTONOMY_POLICY_BLOCKED',
    });
    // The owner remains unconditional.
    expect(verifyTask(lowPerformance, 'WO-HAUL', 'ok', ORG_OWNER_ID).ok).toBe(
      true,
    );
    const permissive: FarmState = {
      ...lowPerformance,
      workerSeams: [
        { workerId: 'W-HAUL', managerId: 'W-FM1', performanceScore: 0.5 },
        { workerId: 'W-FM1', autoVerify: true, reviewThreshold: 0.3 },
      ],
    };
    const allowed = verifyTask(permissive, 'WO-HAUL', 'ok', 'W-FM1');
    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      const seam = allowed.state.workerSeams?.find(
        (entry) => entry.workerId === 'W-HAUL',
      );
      expect(seam?.haulReview).toMatchObject({
        orderId: 'WO-HAUL',
        outcome: 'ok',
        reviewerId: 'W-FM1',
      });
    }
  });
});

describe('PPE coverage and stock', () => {
  test('one respirator covers one hand, not the whole crew', () => {
    const crew = withCrew(
      base(),
      Array.from({ length: 5 }, (_, index) => worker(`W-PPE-${index}`)),
    );
    expect(ppeHazardFactor(crew)).toBe(1);
    expect(
      ppeHazardFactor(withPpe(crew, [{ ppeId: 'respirator', quantity: 1 }])),
    ).toBeCloseTo(0.9, 8);
    expect(
      ppeHazardFactor(withPpe(crew, [{ ppeId: 'respirator', quantity: 5 }])),
    ).toBeCloseTo(0.5, 8);
  });

  test('a full line list still accepts a merge into a stocked line', () => {
    const full = Array.from({ length: MAX_PPE_LINES }, () => ({
      ppeId: 'respirator',
      quantity: 1,
    }));
    const merged = buyPPE(withPpe(base(), full), 'respirator', 1, base().clock);
    expect(merged.ok).toBe(true);

    const refused = buyPPE(withPpe(base(), full), 'goggles', 1, base().clock);
    expect(refused).toMatchObject({ ok: false, code: 'RECORD_CAP_EXCEEDED' });
  });
});

describe('labour compliance notice', () => {
  test('the never-filed notice describes a one-time annual assessment', () => {
    const state = { ...base(), clock: { ...base().clock, day: 70 } };
    const night = advanceLabourComplianceNight(withPpe(state, []));
    const notice = night.notices.find(
      (entry) => entry.code === 'LABOUR_FILING_OVERDUE',
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('assessed once for the year');
    expect(notice?.message).not.toContain('stop further liability');
  });
});

describe('bee chore availability', () => {
  test('an exhausted crew is not reported available', () => {
    const exhausted = withCrew(base(), [
      worker('W-BEE-1', { fatigue: 90 }),
      worker('W-BEE-2', { fatigue: 95 }),
    ]);
    expect(beeChoreWorkerAvailable(exhausted, 'feed')).toBe(false);
    const rested = withCrew(base(), [
      worker('W-BEE-1', { fatigue: 90 }),
      worker('W-BEE-2', { fatigue: 10 }),
    ]);
    expect(beeChoreWorkerAvailable(rested, 'feed')).toBe(true);
  });

  test('an owner-only farm is gated by persisted wellbeing', () => {
    const ownerOnly = withCrew(base(), []);
    expect(beeChoreWorkerAvailable(ownerOnly, 'feed')).toBe(true);
    const tiredOwner: FarmState = {
      ...ownerOnly,
      extendedSystems: {
        ...ownerOnly.extendedSystems,
        wellbeing: {
          ...ownerOnly.extendedSystems?.wellbeing,
          fatigue: 90,
          sleepDebt: 0,
          stress: 0,
          consecutiveWorkDays: 0,
        },
      },
    };
    expect(beeChoreWorkerAvailable(tiredOwner, 'feed')).toBe(false);
  });
});
