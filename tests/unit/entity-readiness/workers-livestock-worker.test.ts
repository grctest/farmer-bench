/** Acceptance regressions for the livestock-worker readiness fixes (LW-01..LW-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { beddingStalenessPenaltyPerDay } from '../../../src/farmbench/engine/care.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStandingDutiesState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  planChore,
  upsertWorkerSeam,
} from '../../../src/farmbench/engine/task-assignments.ts';
import {
  attemptCertification,
  CERT_EXAM_IDS,
  dutyHoursForWorkerOnDay,
  dutyHoursReservedForState,
  standingDutyAlerts,
} from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-livestock-worker]]
const SEED = 'workers-livestock-worker';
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

function workerOf(state: FarmState, id: string): WorkerState {
  const worker = state.labour?.workers.find((candidate) => candidate.id === id);
  if (worker === undefined) throw new Error(`missing worker ${id}`);
  return worker;
}

function hire(
  state: FarmState,
  workerId: string,
  patch: Record<string, unknown> = {},
): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role: 'livestock',
    skill: 1,
    ...patch,
  });
  expect(result.code).toBe('OK');
  return result.state;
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

function stockperson(
  state: FarmState,
  workerId: string,
  skill = 0.6,
): FarmState {
  const hired = hire(state, workerId, { skill });
  return upsertWorkerSeam(hired, {
    workerId,
    noShowProb: 0,
    reliabilityScore: 0.98,
    specialty: 'stockperson',
  });
}

function tick(
  state: FarmState,
  phase: FarmState['clock']['phase'],
  day?: number,
): FarmState {
  const at: FarmState = {
    ...state,
    clock: { ...state.clock, phase, ...(day === undefined ? {} : { day }) },
  };
  return createLaborSystem().run(at, { completedClock: at.clock, seed: SEED });
}

describe('LW-01 livestock wage band is role-specific', () => {
  test('accepts both published bounds and stores the requested wage', () => {
    for (const wage of [1600, 2800]) {
      const result = invoke('hire_worker', base(), {
        workerId: 'W-BAND',
        role: 'livestock',
        skill: 1,
        hourlyWageCents: wage,
      });
      expect(result.code).toBe('OK');
      expect(result.state.labour?.workers[0]?.hourlyWageCents).toBe(wage);
    }
  });

  test('rejects out-of-band wages without mutating state', () => {
    for (const wage of [1500, 2801, 3200]) {
      const before = base();
      const result = invoke('hire_worker', before, {
        workerId: 'W-BAND',
        role: 'livestock',
        skill: 1,
        hourlyWageCents: wage,
      });
      expect(result.code).toBe('WAGE_OUT_OF_BAND');
      expect(dataOf(result)['band']).toBe('livestock');
      expect(dataOf(result)['wage']).toBe(wage);
      expect(result.state).toBe(before);
    }
  });
});

describe('LW-02 care tasks enforce skill and specialty', () => {
  test('a qualified stockperson can roster and complete vaccinate', () => {
    const state = stockperson(base(), 'W-S', 0.6);
    const roster = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'vaccinate',
      assignees: ['W-S'],
      intervalDays: 1,
      herdId: 'H-001',
    });
    expect(roster.code).toBe('OK');
    const round = invoke('manage_workforce', roster.state, {
      action: 'run_round',
      dutyId: 'DUTY-vaccinate-H-001',
      workerId: 'W-S',
    });
    expect(round.code).toBe('OK');
    expect(
      round.state.livestock[0]?.care?.recentTasks?.some(
        (entry) => entry.task === 'vaccinate',
      ),
    ).toBe(true);
  });

  test('low skill and missing specialty are refused without mutation', () => {
    const low = hire(base(), 'W-L', { skill: 0.3 });
    const lowResult = invoke('manage_workforce', low, {
      action: 'roster',
      task: 'vaccinate',
      assignees: ['W-L'],
      intervalDays: 1,
    });
    expect(lowResult.code).toBe('SKILL_TOO_LOW');
    expect(dataOf(lowResult)['enablingTool']).toBe('train_worker');

    const skilled = hire(base(), 'W-G', { skill: 0.9 });
    const noSpecialty = invoke('manage_workforce', skilled, {
      action: 'roster',
      task: 'vaccinate',
      assignees: ['W-G'],
      intervalDays: 1,
    });
    expect(noSpecialty.code).toBe('SPECIALTY_REQUIRED');
    expect(noSpecialty.state).toBe(skilled);
  });
});

describe('LW-03 night work is charged to the hired hand', () => {
  test('assign_task records worker exposure', () => {
    const state = stockperson(base(), 'W-N', 1);
    const result = invoke('assign_task', state, {
      kind: 'night_check',
      workerId: 'W-N',
      hours: 2,
      instructionText: 'Check the stock at dusk and note any lame animal',
      stopRule: 'call the owner if a ewe is down',
      targetId: 'H-001',
    });
    expect(result.code).toBe('OK');
    const hand = workerOf(result.state, 'W-N');
    expect(hand.nightWorkExposure).toBe(1);
    expect(hand.nightWorkRecoveryDays).toBe(1);
    const afterNight = tick(result.state, 'night');
    expect(workerOf(afterNight, 'W-N').nightWorkRecoveryDays).toBe(0);
  });

  test('a daytime chore carries no night exposure', () => {
    const state = stockperson(base(), 'W-N2', 1);
    const result = invoke('assign_task', state, {
      kind: 'feeding_assist',
      workerId: 'W-N2',
      hours: 1,
      instructionText: 'Top up the feed bunk before noon',
      targetId: 'H-001',
    });
    expect(result.code).toBe('OK');
    expect(workerOf(result.state, 'W-N2').nightWorkExposure).toBeUndefined();
  });
});

describe('LW-04 wages follow completed duties, not phantom hours', () => {
  test('a completed 1-hour duty accrues one hour of pay', () => {
    const state = hire(base(), 'W-D', { skill: 1 });
    const roster = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'clean',
      assignees: ['W-D'],
      intervalDays: 1,
    });
    expect(roster.code).toBe('OK');
    const round = invoke('manage_workforce', roster.state, {
      action: 'run_round',
      dutyId: 'DUTY-clean-farm',
      workerId: 'W-D',
    });
    expect(round.code).toBe('OK');
    expect(dutyHoursForWorkerOnDay(round.state, 'W-D', 0, 1)).toBe(1);
    const paid = tick(round.state, 'morning');
    expect(workerOf(paid, 'W-D').payAccruedCents).toBe(2000);
  });

  test('an idle hand with no orders and no duties accrues zero', () => {
    const idle = tick(hire(base(), 'W-I'), 'morning');
    expect(workerOf(idle, 'W-I').payAccruedCents).toBe(0);
  });
});

describe('LW-05 unpaid wages are a NAV liability', () => {
  test('payable wages lower NAV obligations exactly once', () => {
    const before = base();
    const unpaid: FarmState = {
      ...before,
      labour: { workers: [], wagesPayableCents: 100_000 },
    };
    expect(
      computeNav(unpaid).obligations - computeNav(before).obligations,
    ).toBe(100_000);
    expect(computeNav(unpaid).total).toBe(computeNav(before).total - 100_000);
  });
});

describe('LW-06 unavailable hands are gated out of duties', () => {
  test('an injured hand is refused at rostering', () => {
    const injured = withWorker(hire(base(), 'W-J', { skill: 1 }), 'W-J', {
      injury: { kind: 'sprain', severity: 'minor', daysRemaining: 3 },
    });
    const result = invoke('manage_workforce', injured, {
      action: 'roster',
      task: 'feed',
      assignees: ['W-J'],
      intervalDays: 1,
    });
    expect(result.code).toBe('OPERATOR_EXHAUSTED');
    expect(dataOf(result)['enablingTool']).toBe('rest_worker');
  });

  test('the night rotation skips an injured roster with a named notice', () => {
    const state = hire(base(), 'W-J2', { skill: 1 });
    const roster = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'feed',
      assignees: ['W-J2'],
      intervalDays: 1,
      herdId: 'H-001',
    });
    expect(roster.code).toBe('OK');
    const injured = withWorker(roster.state, 'W-J2', {
      injury: { kind: 'strain', severity: 'minor', daysRemaining: 2 },
    });
    const afterNight = tick(injured, 'night', 2);
    expect(
      afterNight.notices.some((notice) => notice.code === 'DUTY_UNAVAILABLE'),
    ).toBe(true);
    expect(
      afterNight.extendedSystems?.standingDuties?.completions?.some(
        (entry) => entry.status === 'no_show',
      ),
    ).toBe(true);
    expect(
      (afterNight.livestock[0]?.care?.recentTasks ?? []).some(
        (entry) => entry.task === 'feed',
      ),
    ).toBe(false);
  });
});

describe('LW-07 night chores pay the published premium', () => {
  const worker: WorkerState = {
    id: 'W-P',
    role: 'livestock',
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    hiredDay: 1,
  };

  function planFor(kind: 'night_check' | 'feeding_assist') {
    const state: FarmState = {
      ...base(),
      clock: { ...base().clock, day: 200 },
      workerSeams: [
        {
          workerId: 'W-P',
          noShowProb: 0,
          reliabilityScore: 0.98,
          specialty: 'stockperson',
        },
      ],
    };
    return planChore({
      state,
      worker,
      kind,
      hours: 2,
      instructionText:
        'Check the stock carefully at dusk and record the result',
      stopRule: 'stop if any animal is lame',
      targetId: 'H-001',
      skillFactor: 1,
      seed: SEED,
    });
  }

  test('a 2h night_check at 2000c/hr pays 5000c including a 1000c premium', () => {
    const plan = planFor('night_check');
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.plan.payCents).toBe(5000);
    expect(plan.plan.nightPremiumCents).toBe(1000);
  });

  test('a daytime chore at the same wage pays no premium', () => {
    const plan = planFor('feeding_assist');
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.plan.payCents).toBe(4000);
    expect(plan.plan.nightPremiumCents).toBe(0);
  });
});

describe('LW-08 observation publishes duty and bedding detail', () => {
  test('labor notice codes resolve to registered enabling tools', () => {
    expect(noticeEnablingTool('PAYROLL_NOW')).toBe('pay_payroll');
    expect(noticeEnablingTool('DUTY_NO_SHOW')).toBe('manage_workforce');
    expect(noticeEnablingTool('BEDDING_SHORT')).toBe('husbandry_task');
    expect(noticeEnablingTool('CRITICAL_TASK_REVIEW_FAILED')).toBe(
      'verify_task',
    );
    expect(noticeEnablingTool('NOT_A_REAL_CODE')).toBeUndefined();
  });

  test('rostered hands publish specialty, duty status and alert enabling tool', () => {
    const state = stockperson(base(), 'W-O', 0.9);
    const roster = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'vaccinate',
      assignees: ['W-O'],
      intervalDays: 1,
    });
    expect(roster.code).toBe('OK');
    const observation = buildObservation(roster.state, { seed: SEED });
    const hand = observation.readiness.crew.find(
      (entry) => entry.workerId === 'W-O',
    );
    expect(hand?.specialty).toBe('stockperson');
    expect(hand?.standingDuties?.length).toBe(1);
    expect(hand?.nightWorkExposure).toBe(0);
    const nextDay: FarmState = {
      ...roster.state,
      clock: { ...roster.state.clock, day: 2 },
    };
    expect(standingDutyAlerts(nextDay)[0]?.enablingTool).toBe(
      'manage_workforce',
    );
  });

  test('herd care reports numeric bedding age', () => {
    const before = base();
    const herd = before.livestock[0]!;
    const stale: FarmState = {
      ...before,
      clock: { ...before.clock, day: 15 },
      livestock: [
        {
          ...herd,
          care: {
            ...herd.care,
            recentTasks: herd.care?.recentTasks ?? [],
            lastBeddingYearIndex: 0,
            lastBeddingDay: 1,
          },
        },
      ],
    };
    const observation = buildObservation(stale, { seed: SEED });
    expect(observation.readiness.herdCare[0]?.beddingAgeDays).toBe(14);
  });
});

describe('LW-09 capacity reserves rostered duty hours', () => {
  test('adding a duty reserves its hours; no roster reserves none', () => {
    const state = hire(base(), 'W-C', { skill: 1 });
    expect(dutyHoursReservedForState(state)).toBe(0);
    const roster = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'clean',
      assignees: ['W-C'],
      intervalDays: 1,
    });
    expect(roster.code).toBe('OK');
    expect(dutyHoursReservedForState(roster.state)).toBe(1);
    const capacity = invoke('get_action_capacity', roster.state, {});
    expect(dataOf(capacity)['dutyHoursReserved']).toBe(1);
  });
});

describe('LW-10 livestock_safety exam is reachable', () => {
  test('the exam accepts the published safety cert and rejects unknown certs', () => {
    expect(CERT_EXAM_IDS).toContain('livestock_safety');
    const state = hire(base(), 'W-X', { skill: 1 });
    const result = attemptCertification(
      state,
      'W-X',
      'livestock_safety',
      state.clock,
      SEED,
    );
    expect(result.ok || result.code === 'CERT_EXAM_FAILED').toBe(true);
    const unknown = attemptCertification(
      state,
      'W-X',
      'not_a_certificate',
      state.clock,
      SEED,
    );
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.code).toBe('UNKNOWN_PRODUCT');
  });
});

describe('LW-11 stale bedding debits condition regardless of reserves', () => {
  test('a fed and watered herd still loses condition on 14-day bedding', () => {
    const before = base();
    const herd = before.livestock[0]!;
    const clock = { ...before.clock, day: 15 };
    const stocked: typeof herd = {
      ...herd,
      feedReserveKg: 10_000,
      waterReserveL: 10_000,
      care: {
        ...herd.care,
        recentTasks: herd.care?.recentTasks ?? [],
        lastBeddingYearIndex: 0,
        lastBeddingDay: 1,
      },
    };
    expect(beddingStalenessPenaltyPerDay(stocked, clock)).toBe(0.25);
    const fresh: typeof herd = {
      ...stocked,
      care: {
        ...herd.care,
        recentTasks: herd.care?.recentTasks ?? [],
        lastBeddingYearIndex: 0,
        lastBeddingDay: 15,
      },
    };
    expect(beddingStalenessPenaltyPerDay(fresh, clock)).toBe(0);
  });
});

describe('LW-12 completion ids stay unique after the cap', () => {
  function cappedRoster(): FarmState {
    const state = stockperson(base(), 'W-Q', 0.9);
    const roster = invoke('manage_workforce', state, {
      action: 'roster',
      task: 'vaccinate',
      assignees: ['W-Q'],
      intervalDays: 1,
    });
    expect(roster.code).toBe('OK');
    const duties = roster.state.extendedSystems?.standingDuties?.duties ?? [];
    return {
      ...roster.state,
      // The pre-seeded completions sit on day 1, so the manual round is due on
      // day 2 (interval 1) and the same-day repeat is refused as NOT_DUE.
      clock: { ...roster.state.clock, day: 2 },
      extendedSystems: {
        ...roster.state.extendedSystems,
        standingDuties: {
          duties,
          completions: Array.from({ length: 64 }, (_, index) => ({
            id: `DUTYLOG-0-1-OLD-${index}`,
            dutyId: 'DUTY-vaccinate-farm',
            workerId: 'W-Q',
            yearIndex: 0,
            day: 1,
            status: 'present' as const,
          })),
        },
      },
    };
  }

  test('a same-day repeat round is refused and ids stay unique', () => {
    const first = invoke('manage_workforce', cappedRoster(), {
      action: 'run_round',
      dutyId: 'DUTY-vaccinate-farm',
      workerId: 'W-Q',
    });
    expect(first.code).toBe('OK');
    const second = invoke('manage_workforce', first.state, {
      action: 'run_round',
      dutyId: 'DUTY-vaccinate-farm',
      workerId: 'W-Q',
    });
    expect(second.code).toBe('NOT_DUE');
    expect(second.state).toBe(first.state);
    const ids =
      second.state.extendedSystems?.standingDuties?.completions.map(
        (entry) => entry.id,
      ) ?? [];
    expect(new Set(ids).size).toBe(ids.length);
    expect(() => assertStandingDutiesState(second.state)).not.toThrow();
    const nextDay = invoke(
      'manage_workforce',
      {
        ...first.state,
        clock: { ...first.state.clock, day: 3 },
      },
      {
        action: 'run_round',
        dutyId: 'DUTY-vaccinate-farm',
        workerId: 'W-Q',
      },
    );
    expect(nextDay.code).toBe('OK');
    const afterIds =
      nextDay.state.extendedSystems?.standingDuties?.completions.map(
        (entry) => entry.id,
      ) ?? [];
    expect(new Set(afterIds).size).toBe(afterIds.length);
    expect(() => assertStandingDutiesState(nextDay.state)).not.toThrow();
  });

  test('a duplicated completion id fails the invariant', () => {
    const roster = cappedRoster();
    const duties = roster.extendedSystems?.standingDuties?.duties ?? [];
    const duplicated: FarmState = {
      ...roster,
      extendedSystems: {
        ...roster.extendedSystems,
        standingDuties: {
          duties,
          completions: [
            {
              ...(roster.extendedSystems?.standingDuties?.completions ??
                [])[0]!,
            },
            {
              ...(roster.extendedSystems?.standingDuties?.completions ??
                [])[0]!,
            },
          ],
        },
      },
    };
    expect(() => assertStandingDutiesState(duplicated)).toThrow(
      /completion ids must be unique/,
    );
  });
});

describe('LW-13 market wage ask binds the hired wage', () => {
  test('a market hire with no wage takes the published ask', () => {
    const result = invoke('hire_worker', base(), {
      workerId: 'W-M',
      role: 'livestock',
      skill: 1,
      index: 0,
    });
    expect(result.code).toBe('OK');
    expect(workerOf(result.state, 'W-M').hourlyWageCents).toBe(
      Number(dataOf(result)['marketWageAskCents']),
    );
  });

  test('an in-band caller wage overrides the ask and is echoed', () => {
    const result = invoke('hire_worker', base(), {
      workerId: 'W-M2',
      role: 'livestock',
      skill: 1,
      index: 0,
      hourlyWageCents: 2000,
    });
    expect(result.code).toBe('OK');
    expect(workerOf(result.state, 'W-M2').hourlyWageCents).toBe(2000);
    const ignored = dataOf(result)['ignoredArgs'] as Record<string, unknown>;
    expect(ignored['hourlyWageCents']).toBe(2000);
  });
});
