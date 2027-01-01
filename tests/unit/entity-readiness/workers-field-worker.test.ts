/** Acceptance regressions for the `field` Field worker readiness fixes (FW-01..FW-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  ORG_OWNER_ID,
  verifyTask,
} from '../../../src/farmbench/engine/delegation.ts';
import {
  fatigueGainForHours,
  NIGHT_FATIGUE_RECOVERY_POINTS,
  type WorkerState,
  workerAvailable,
} from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { onboardingRampDays } from '../../../src/farmbench/engine/labour-ramp.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { crewPayRampProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  capacityResourcesForState,
  phaseCapacity,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  FIELD_WORK_MIN_SKILL,
  planChore,
  TASK_KIND_SPECS,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { setAutonomyPolicy } from '../../../src/farmbench/engine/worker-performance.ts';
import { workerSkillFactor } from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const SEED = 'workers-field-worker';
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

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function hire(
  state: FarmState,
  workerId: string,
  patch: Record<string, unknown> = {},
): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role: 'field',
    skill: 1,
    ...patch,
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
  return {
    ...state,
    labour: {
      workers: (state.labour?.workers ?? []).map((worker) =>
        worker.id === workerId ? { ...worker, ...patch } : worker,
      ),
      wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    },
  };
}

function night(state: FarmState, seed = SEED): FarmState {
  const atNight: FarmState = {
    ...state,
    clock: { ...state.clock, phase: 'night' },
  };
  return createLaborSystem().run(atNight, {
    completedClock: atNight.clock,
    seed,
  });
}

function task(
  id: string,
  overrides: Partial<TaskAssignmentState> = {},
): TaskAssignmentState {
  return {
    id,
    kind: 'ditch_mowing',
    status: 'accepted',
    workerId: 'W-F1',
    managerId: 'W-F1',
    yearIndex: 0,
    day: 1,
    hours: 4,
    ...overrides,
  };
}

describe('FW-01 field wage band is enforced at hire', () => {
  test('accepts the field ceiling and rejects a wage above it', () => {
    const atCeiling = invoke('hire_worker', base(), {
      workerId: 'W-BAND',
      role: 'field',
      skill: 1,
      hourlyWageCents: 2600,
    });
    expect(atCeiling.code).toBe('OK');
    expect(atCeiling.state.labour?.workers[0]?.hourlyWageCents).toBe(2600);

    const above = invoke('hire_worker', base(), {
      workerId: 'W-BAND',
      role: 'field',
      skill: 1,
      hourlyWageCents: 3200,
    });
    expect(above.code).toBe('WAGE_OUT_OF_BAND');
    expect(dataOf(above)).toMatchObject({
      min: 1500,
      max: 2600,
      role: 'field',
    });
  });

  test('the machinery band still admits its 3200 ceiling', () => {
    const operator = invoke('hire_worker', base(), {
      workerId: 'W-OP',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 3200,
    });
    expect(operator.code).toBe('OK');
  });
});

describe('FW-02 ordinary hands recover fatigue at night', () => {
  test('a rested night sheds 12 points and never goes below zero', () => {
    expect(NIGHT_FATIGUE_RECOVERY_POINTS).toBe(12);
    const fatigued = withWorker(hire(base(), 'W-F1'), 'W-F1', { fatigue: 80 });
    expect(night(fatigued).labour?.workers[0]?.fatigue).toBe(
      80 - NIGHT_FATIGUE_RECOVERY_POINTS,
    );
    const nearlyRested = withWorker(hire(base(), 'W-F1'), 'W-F1', {
      fatigue: 8,
    });
    expect(night(nearlyRested).labour?.workers[0]?.fatigue).toBe(0);
  });

  test('a day pass does not apply night recovery', () => {
    const fatigued = withWorker(hire(base(), 'W-F1'), 'W-F1', { fatigue: 80 });
    const day = createLaborSystem().run(fatigued, {
      completedClock: fatigued.clock,
      seed: SEED,
    });
    expect(day.labour?.workers[0]?.fatigue).toBeGreaterThanOrEqual(80);
  });
});

describe('FW-03 onboarding ramp reduces capacity', () => {
  test('a newly hired hand contributes fewer crew hours than a skilled one', () => {
    const state = hire(base(), 'W-NEW', { skill: 0.5 });
    const skilled = withWorker(state, 'W-NEW', { skill: 1 });
    const newResources = capacityResourcesForState(state);
    const skilledResources = capacityResourcesForState(skilled);
    expect(newResources.effectiveCrewHoursFactor).toBeLessThan(1);
    expect(skilledResources.effectiveCrewHoursFactor).toBe(1);
    const newHours = phaseCapacity(state.clock, newResources).crewHours;
    const skilledHours = phaseCapacity(state.clock, skilledResources).crewHours;
    expect(newHours).toBeLessThan(skilledHours);
    expect(newHours / skilledHours).toBeCloseTo(0.9, 2);
  });

  test('a fully ramped farm keeps the published factor of one', () => {
    const solo = capacityResourcesForState(base());
    expect(solo.effectiveCrewHoursFactor).toBe(1);
    expect(phaseCapacity(base().clock, solo).crewHours).toBeGreaterThan(0);
  });
});

describe('FW-04 worker-bound chores reach field state', () => {
  test('a scouting transect appends a noisy field observation', () => {
    const hired = hire(base(), 'W-F1', { skill: 1 });
    const result = invoke('assign_task', hired, {
      kind: 'scouting_transect',
      workerId: 'W-F1',
      fieldId: 'F-001',
      targetId: 'F-001',
      hours: 2,
      instructionText: 'Walk the north transect and record pest pressure',
      stopRule: 'stop at the fence line',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['scoutingFieldId']).toBe('F-001');
    const field = result.state.fields.find(
      (candidate) => candidate.id === 'F-001',
    );
    expect(field?.scoutingHistory?.length).toBeGreaterThan(0);
    expect(field?.scoutingHistory?.[0]?.source).toBe('walk');
    expect(field?.scoutingHistory?.[0]?.pressure).toBeGreaterThanOrEqual(0);
  });

  test('an unresolvable field target is rejected before the ticket is written', () => {
    const hired = hire(base(), 'W-F1', { skill: 1 });
    const result = invoke('assign_task', hired, {
      kind: 'scouting_transect',
      workerId: 'W-F1',
      targetId: 'F-NOPE',
      hours: 2,
      instructionText: 'Walk the north transect and record pest pressure',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state.taskAssignments ?? []).toEqual(
      hired.taskAssignments ?? [],
    );
  });

  test('a worker-bound soil test charges the hand instead of free owner time', () => {
    const hired = withWorker(hire(base(), 'W-F1', { skill: 1 }), 'W-F1', {
      fatigue: 0,
    });
    const result = invoke('soil_test', hired, {
      fieldId: 'F-001',
      workerId: 'W-F1',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['workerId']).toBe('W-F1');
    expect(data['workerPayCents']).toBeGreaterThanOrEqual(0);
    expect(result.state.labour?.workers[0]?.payAccruedCents).toBe(
      (hired.labour?.workers[0]?.payAccruedCents as number) +
        (data['workerPayCents'] as number),
    );
  });

  test('an unknown or exhausted worker cannot bind a soil test', () => {
    const hired = hire(base(), 'W-F1', { skill: 1 });
    expect(
      invoke('soil_test', hired, { fieldId: 'F-001', workerId: 'W-MISSING' })
        .code,
    ).toBe('UNKNOWN_WORKER');
    const exhausted = withWorker(hired, 'W-F1', { fatigue: 95 });
    expect(
      invoke('soil_test', exhausted, { fieldId: 'F-001', workerId: 'W-F1' })
        .code,
    ).toBe('OPERATOR_EXHAUSTED');
  });
});

describe('FW-05 market wage ask reaches the hired hand', () => {
  test('a market candidate is hired at its published ask, bounded to the role band', () => {
    const market = invoke('get_hire_market', base(), {});
    expect(market.code).toBe('OK');
    const candidates = dataOf(market)['candidates'] as readonly {
      readonly index: number;
      readonly wageAskCents: number;
    }[];
    expect(candidates.length).toBeGreaterThan(1);
    const candidate = candidates[0]!;
    const hired = invoke('hire_worker', base(), {
      workerId: 'W-MKT',
      role: 'field',
      index: candidate.index,
    });
    expect(hired.code).toBe('OK');
    expect(dataOf(hired)['wageBasis']).toBe('market');
    expect(hired.state.labour?.workers[0]?.hourlyWageCents).toBe(
      Math.min(2600, Math.max(1500, candidate.wageAskCents)),
    );
  });

  test('an explicit caller wage overrides the market ask', () => {
    const hired = invoke('hire_worker', base(), {
      workerId: 'W-CALLER',
      role: 'field',
      index: 0,
      skill: 1,
      hourlyWageCents: 1800,
    });
    expect(hired.code).toBe('OK');
    expect(dataOf(hired)['wageBasis']).toBe('caller');
    expect(hired.state.labour?.workers[0]?.hourlyWageCents).toBe(1800);
  });
});

describe('FW-06 observation reports remaining ramp and worker economics', () => {
  test('remaining ramp days shrink with elapsed hire days', () => {
    const state = hire(base(), 'W-F1', { skill: 0.5 });
    const worker = state.labour!.workers[0]!;
    const older = withWorker(state, 'W-F1', {
      hiredDay: state.clock.day - 10,
    });
    const olderWorker = older.labour!.workers[0]!;
    expect(onboardingRampDays(worker, state.clock.phase)).toBeGreaterThan(10);
    expect(
      crewPayRampProjection(worker, state).rampDaysRemaining,
    ).toBeGreaterThan(0);
    expect(crewPayRampProjection(olderWorker, older).rampDaysRemaining).toBe(
      crewPayRampProjection(worker, state).rampDaysRemaining - 10,
    );
    expect(crewPayRampProjection(olderWorker, older).withheldPayCents).toBe(0);
  });

  test('crew readiness discloses wage, shift, no-show and injury', () => {
    const injured = withWorker(hire(base(), 'W-F1', { skill: 1 }), 'W-F1', {
      injury: { kind: 'strain', severity: 'minor', daysRemaining: 2 },
    });
    const member = buildObservation(injured, {
      seed: SEED,
    }).readiness.crew.find((candidate) => candidate.workerId === 'W-F1');
    expect(member?.hourlyWageCents).toBe(2000);
    expect(member?.shiftHours).toBe(8);
    expect(member?.noShowProb).toBe(0);
    expect(member?.injury?.daysRemaining).toBe(2);
  });
});

describe('FW-07 injury clears during approved leave', () => {
  test('two nights on leave clear a two-day strain', () => {
    const injured = withWorker(hire(base(), 'W-F1', { skill: 1 }), 'W-F1', {
      injury: { kind: 'strain', severity: 'minor', daysRemaining: 2 },
      timeOffDays: 2,
    });
    const first = night(injured);
    expect(first.labour?.workers[0]?.injury?.daysRemaining).toBe(1);
    const second = night(first);
    expect(second.labour?.workers[0]?.injury).toBeUndefined();
  });

  describe('FW-illness temporary worker absences', () => {
    // @lat: [[unit-engine#Engine unit tests#worker illness and reassignment#Seeded absence removes a worker from scheduling]]
    test('illness is seed-addressed and temporarily removes a worker from scheduling', () => {
      const healthy = hire(base(), 'W-F1', { skill: 1 });
      const sick = night(healthy, '271');
      const worker = sick.labour?.workers.find(
        (candidate) => candidate.id === 'W-F1',
      );

      expect(worker?.illness?.daysRemaining).toBeGreaterThanOrEqual(2);
      expect(worker?.illness?.daysRemaining).toBeLessThanOrEqual(4);
      expect(workerAvailable(worker!, 8)).toBe(false);
      expect(
        sick.notices.some((notice) => notice.code === 'WORKER_ILLNESS'),
      ).toBe(true);
    });

    // @lat: [[unit-engine#Engine unit tests#worker illness and reassignment#Night recovery restores worker availability]]
    test('the absence clears at Night and restores worker availability', () => {
      const sick = withWorker(hire(base(), 'W-F1', { skill: 1 }), 'W-F1', {
        illness: { daysRemaining: 1 },
      });
      expect(workerAvailable(sick.labour!.workers[0]!, 8)).toBe(false);

      const recovered = night(sick);

      expect(recovered.labour?.workers[0]?.illness).toBeUndefined();
      expect(workerAvailable(recovered.labour!.workers[0]!, 8)).toBe(true);
    });
  });

  test('without leave the ordinary night pass also ticks the injury', () => {
    const injured = withWorker(hire(base(), 'W-F1', { skill: 1 }), 'W-F1', {
      injury: { kind: 'strain', severity: 'minor', daysRemaining: 1 },
    });
    expect(night(injured).labour?.workers[0]?.injury).toBeUndefined();
  });
});

describe('FW-08 autonomy policy gates manual foreman review', () => {
  function withForeman(
    state: FarmState,
    threshold: number,
    autoVerify: boolean,
  ) {
    const foremanState: FarmState = {
      ...state,
      labour: {
        ...(state.labour ?? { wagesPayableCents: 0 }),
        workers: (state.labour?.workers ?? []).map((worker) =>
          worker.id === 'W-F1' ? { ...worker, role: 'foreman' } : worker,
        ),
      },
      taskAssignments: [task('TASK-REVIEW')],
    };
    const policy = setAutonomyPolicy(
      foremanState,
      'W-F1',
      threshold,
      autoVerify,
    );
    expect(policy.ok).toBe(true);
    return policy.ok ? policy.state : foremanState;
  }

  test('autoVerify off blocks a foreman while the owner stays unconditional', () => {
    const blocked = withForeman(hire(base(), 'W-F1'), 0.5, false);
    expect(verifyTask(blocked, 'TASK-REVIEW', 'ok', 'W-F1').ok).toBe(false);
    expect(verifyTask(blocked, 'TASK-REVIEW', 'ok', 'W-F1')).toMatchObject({
      code: 'AUTONOMY_POLICY_BLOCKED',
    });
    expect(verifyTask(blocked, 'TASK-REVIEW', 'ok', ORG_OWNER_ID).ok).toBe(
      true,
    );
  });

  test('a sufficient review floor permits verification and a high floor blocks it', () => {
    const allowed = withForeman(hire(base(), 'W-F1'), 0.5, true);
    expect(verifyTask(allowed, 'TASK-REVIEW', 'ok', 'W-F1').ok).toBe(true);
    const denied = withForeman(hire(base(), 'W-F1'), 0.99, true);
    expect(verifyTask(denied, 'TASK-REVIEW', 'ok', 'W-F1')).toMatchObject({
      code: 'AUTONOMY_POLICY_BLOCKED',
    });
  });
});

describe('FW-09 chore fatigue follows the published 8-hour threshold', () => {
  test('short chores add no fatigue; long chores use five points per excess hour', () => {
    expect(fatigueGainForHours(6)).toBe(0);
    expect(fatigueGainForHours(8)).toBe(0);
    expect(fatigueGainForHours(10)).toBe(10);
    expect(fatigueGainForHours(100)).toBe(100);

    const state = hire(base(), 'W-F1', { skill: 1 });
    const worker = state.labour!.workers[0]!;
    const shortChore = planChore({
      state,
      worker,
      kind: 'records_filing',
      hours: 6,
      targetId: 'F-001',
      instructionText: 'File the F-001 delivery tickets in the office cabinet',
      seed: SEED,
    });
    expect(shortChore.ok && shortChore.plan.fatigueGain).toBe(0);
    const longChore = planChore({
      state,
      worker,
      kind: 'records_filing',
      hours: 10,
      targetId: 'F-001',
      instructionText: 'File the F-001 delivery tickets in the office cabinet',
      seed: SEED,
    });
    expect(longChore.ok && longChore.plan.fatigueGain).toBe(10);
  });
});

describe('FW-10 field skill floors share one published constant', () => {
  test('field chore specs consume FIELD_WORK_MIN_SKILL', () => {
    expect(FIELD_WORK_MIN_SKILL).toBe(0.5);
    for (const kind of [
      'scouting_transect',
      'parts_run',
      'forage_cut_check',
      'spray_guard',
      'harvest_support',
    ] as const) {
      expect(TASK_KIND_SPECS[kind].minSkill).toBe(FIELD_WORK_MIN_SKILL);
    }
    expect(TASK_KIND_SPECS.lambing_watch.minSkill).toBe(0.6);
    expect(TASK_KIND_SPECS.ditch_mowing.minSkill).toBe(0.4);
  });
});

describe('FW-11 maximum-length overtime eventually exhausts a hand', () => {
  test('consecutive 12 h days cross the 90-point cutoff and refuse', () => {
    let state = hire(base(), 'W-F1', { skill: 1 });
    state = {
      ...state,
      workerSeams: (state.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-F1'
          ? { ...seam, noShowProb: 0, reliabilityScore: 1 }
          : seam,
      ),
    };
    let refused = false;
    let workedDays = 0;
    for (let dayIndex = 0; dayIndex < 16; dayIndex += 1) {
      const assigned = invoke('assign_task', state, {
        kind: 'water_round',
        workerId: 'W-F1',
        targetId: 'F-001',
        hours: 12,
        instructionText:
          'Check water troughs across all paddocks and report issues',
        stopRule: 'stop after all troughs are checked',
      });
      if (assigned.code === 'OPERATOR_EXHAUSTED') {
        refused = true;
        break;
      }
      expect(assigned.code).toBe('OK');
      const settled = night(assigned.state);
      workedDays += 1;
      state = {
        ...settled,
        clock: {
          ...settled.clock,
          day: settled.clock.day + 1,
          phase: 'morning' as const,
        },
      };
    }
    expect(refused).toBe(true);
    expect(workedDays).toBeLessThan(16);
  });
});

describe('FW-12 critical chore pay waits for review', () => {
  test('unreviewed critical pay is escrowed on failure and released by verify_task', () => {
    let state = hire(base(), 'W-F1', { skill: 1 });
    state = {
      ...state,
      workerSeams: (state.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-F1'
          ? { ...seam, noShowProb: 0, reliabilityScore: 1 }
          : seam,
      ),
    };
    const assigned = invoke('assign_task', state, {
      kind: 'ditch_mowing',
      workerId: 'W-F1',
      targetId: 'F-001',
      hours: 8,
      instructionText: 'Mow the north ditch banks and clear culverts',
      stopRule: 'stop at the property corner',
    });
    expect(assigned.code).toBe('OK');
    state = assigned.state;
    const taskId = (dataOf(assigned) as { taskId: string }).taskId;
    const stagedTask = state.taskAssignments?.find(
      (entry) => entry.id === taskId,
    );
    expect(stagedTask?.pendingReviewPayCents).toBeGreaterThan(0);
    expect(state.labour?.workers[0]?.payAccruedCents).toBe(0);

    const nightOne = night(state);
    expect(
      nightOne.taskAssignments?.find((entry) => entry.id === taskId)?.status,
    ).toBe('accepted');
    expect(nightOne.labour?.workers[0]?.withheldPayCents ?? 0).toBe(0);
    const nightTwo = night({
      ...nightOne,
      clock: {
        ...nightOne.clock,
        day: nightOne.clock.day + 1,
        phase: 'morning' as const,
      },
    });
    const failedTask = nightTwo.taskAssignments?.find(
      (entry) => entry.id === taskId,
    );
    expect(failedTask?.status).toBe('failed');
    const escrowCents = stagedTask?.pendingReviewPayCents ?? 0;
    expect(nightTwo.labour?.workers[0]?.withheldPayCents).toBe(escrowCents);
    expect(nightTwo.labour?.wagesPayableCents).toBe(0);
    expect(
      nightTwo.notices.some(
        (notice) => notice.code === 'CRITICAL_TASK_REVIEW_FAILED',
      ),
    ).toBe(true);

    const verified = invoke('verify_task', nightTwo, {
      taskId,
      outcome: 'ok',
    });
    expect(verified.code).toBe('OK');
    expect(verified.state.labour?.workers[0]?.withheldPayCents).toBe(0);
    expect(verified.state.labour?.wagesPayableCents).toBe(escrowCents);
  });
});

describe('FW-13 onboarding ramp reaches the harvest skill factor', () => {
  test('a still-ramping hand grades below a fully ramped hand of the same skill', () => {
    const fresh = hire(base(), 'W-NEW', { skill: 0.5 });
    const ramped = withWorker(fresh, 'W-NEW', {
      hiredDay: fresh.clock.day - 60,
      hiredYearIndex: fresh.clock.yearIndex,
    });
    expect(workerSkillFactor(fresh, 'W-NEW', 'harvest')).toBeLessThan(
      workerSkillFactor(ramped, 'W-NEW', 'harvest'),
    );
  });
});
