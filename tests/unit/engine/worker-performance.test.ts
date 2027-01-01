/** Worker performance feedback: rolling scores, coaching, autonomy and conduct. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advanceDelegationNight } from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWorkerPerformanceNight,
  coachWorker,
  DEFAULT_DELEGATION_QUALITY,
  DEFAULT_PERFORMANCE_SCORE,
  delegationQuality,
  performanceScore,
  setAutonomyPolicy,
  warnWorker,
  workerPerformanceReport,
  workerPerformanceTier,
} from '../../../src/farmbench/engine/worker-performance.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function hand(id: string, role: string): WorkerState {
  return {
    id,
    role,
    skill: 1,
    hourlyWageCents: 1500,
    shiftHours: 10,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  };
}

function task(
  id: string,
  workerId: string,
  status: 'verified' | 'failed' | 'refused' | 'done',
  reviewState?: 'reviewed_ok' | 'reviewed_bad',
  managerId?: string,
): TaskAssignmentState {
  return {
    id,
    kind: 'night_check',
    workerId,
    yearIndex: 0,
    day: 1,
    status,
    ...(reviewState === undefined ? {} : { reviewState }),
    ...(managerId === undefined ? {} : { managerId }),
  };
}

function staffed(tasks: readonly TaskAssignmentState[] = []): FarmState {
  return {
    ...buildStartingState(catalog),
    labour: {
      workers: [hand('W-1', 'hand'), hand('W-2', 'foreman')],
      wagesPayableCents: 0,
    },
    taskAssignments: [...tasks],
  };
}

// @lat: [[unit-engine#Worker performance feedback]]
describe('worker performance feedback', () => {
  test('tier bands are bounded and reject invalid scores', () => {
    expect(workerPerformanceTier(0.9)).toBe('strong');
    expect(workerPerformanceTier(0.7)).toBe('steady');
    expect(workerPerformanceTier(0.5)).toBe('watch');
    expect(workerPerformanceTier(0.2)).toBe('poor');
    expect(() => workerPerformanceTier(1.2)).toThrow();
  });

  test('night pass folds a reviewed task once and is idempotent', () => {
    const state = staffed([task('T-001', 'W-1', 'verified', 'reviewed_ok')]);
    const first = advanceWorkerPerformanceNight(state);
    const seam = first.workerSeams?.find((item) => item.workerId === 'W-1');
    expect(seam?.tasksCompleted).toBe(1);
    expect(seam?.performanceScore).toBeGreaterThan(DEFAULT_PERFORMANCE_SCORE);
    const second = advanceWorkerPerformanceNight(first);
    expect(second.workerSeams).toEqual(first.workerSeams);
  });

  test('a bad review lowers score and increments rework', () => {
    const state = staffed([task('T-002', 'W-1', 'verified', 'reviewed_bad')]);
    const next = advanceWorkerPerformanceNight(state);
    const seam = next.workerSeams?.find((item) => item.workerId === 'W-1');
    expect(seam?.reworkCount).toBe(1);
    expect(seam?.performanceScore).toBeLessThan(DEFAULT_PERFORMANCE_SCORE);
  });

  test('coaching needs completed work and raises score within its cap', () => {
    const fresh = staffed();
    expect(coachWorker(fresh, 'W-1')).toEqual({
      ok: false,
      code: 'VALIDATION_ERROR',
    });
    let state = advanceWorkerPerformanceNight(
      staffed([task('T-003', 'W-1', 'verified', 'reviewed_ok')]),
    );
    const first = coachWorker(state, 'W-1');
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('coach failed');
    expect(
      first.state.workerSeams?.find((s) => s.workerId === 'W-1')?.coachingCount,
    ).toBe(1);
    state = first.state;
    const before = performanceScore(
      state.workerSeams?.find((s) => s.workerId === 'W-1'),
    );
    const warned = warnWorker(state, 'W-1');
    expect(warned.ok).toBe(true);
    if (!warned.ok) throw new TypeError('warn failed');
    expect(
      performanceScore(
        warned.state.workerSeams?.find((s) => s.workerId === 'W-1'),
      ),
    ).toBeLessThan(before);
  });

  test('a bad review drags quality below an unreviewed task', () => {
    const reviewed = staffed([
      task('T-010', 'W-1', 'verified', 'reviewed_ok'),
      task('T-011', 'W-1', 'verified', 'reviewed_bad'),
    ]);
    const okOnly = staffed([task('T-010', 'W-1', 'verified', 'reviewed_ok')]);
    expect(delegationQuality(reviewed)).toBeLessThan(delegationQuality(okOnly));
  });

  test('autonomy policy requires a foreman and a bounded threshold', () => {
    const state = staffed();
    expect(setAutonomyPolicy(state, 'W-1', 0.5, true)).toEqual({
      ok: false,
      code: 'FOREMAN_NOT_AUTHORISED',
    });
    expect(setAutonomyPolicy(state, 'W-2', 1.5, true)).toEqual({
      ok: false,
      code: 'VALIDATION_ERROR',
    });
    const result = setAutonomyPolicy(state, 'W-2', 0.4, true);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('policy failed');
    expect(
      result.state.workerSeams?.find((s) => s.workerId === 'W-2')?.autoVerify,
    ).toBe(true);
  });

  test('auto-verify lets a foreman close a critical task without owner review', () => {
    const base = staffed([task('T-004', 'W-1', 'done', undefined, 'W-2')]);
    const state = { ...base, clock: { ...base.clock, day: 2 } };
    const before = advanceDelegationNight(state);
    expect(before.taskAssignments?.[0]?.status).toBe('failed');
    const policy = setAutonomyPolicy(state, 'W-2', 0.4, true);
    expect(policy.ok).toBe(true);
    if (!policy.ok) throw new TypeError('policy failed');
    const after = advanceDelegationNight(policy.state);
    expect(after.taskAssignments?.[0]?.status).toBe('verified');
    expect(after.taskAssignments?.[0]?.reviewState).toBe('reviewed_ok');
  });

  test('done tasks with recorded work quality move the rolling score', () => {
    const base = staffed();
    const state = {
      ...base,
      taskAssignments: [
        {
          id: 'T-QUAL',
          kind: 'water_round' as const,
          workerId: 'W-1',
          yearIndex: 0,
          day: 1,
          status: 'done' as const,
          workQuality: 'good' as const,
        },
      ],
    };
    const next = advanceWorkerPerformanceNight(state);
    const seam = next.workerSeams?.find((item) => item.workerId === 'W-1');
    expect(seam?.performanceScore).toBeGreaterThan(DEFAULT_PERFORMANCE_SCORE);
  });

  test('standing-duty results survive a night with overdue tasks', () => {
    const base = staffed();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 5 },
      extendedSystems: {
        ...base.extendedSystems,
        standingDuties: {
          duties: [
            {
              id: 'DUTY-1',
              task: 'water',
              assignees: ['W-1'],
              intervalDays: 1,
              lastDoneYearIndex: 0,
              lastDoneDay: 1,
              phase: 'morning',
            },
          ],
          completions: [],
        },
      },
      taskAssignments: [
        {
          id: 'T-DUTY',
          kind: 'water_round',
          workerId: 'W-1',
          yearIndex: 0,
          day: 1,
          status: 'accepted',
        },
      ],
    };
    const next = advanceDelegationNight(state, 'standing-duty-regression');
    expect(next.extendedSystems?.standingDuties?.completions).toHaveLength(1);
    expect(next.taskAssignments?.[0]?.status).toBe('done');
  });

  test('delegation quality is neutral with no tasks and rises with good reviews', () => {
    expect(delegationQuality(staffed())).toBe(DEFAULT_DELEGATION_QUALITY);
    const reviewed = staffed([task('T-005', 'W-1', 'verified', 'reviewed_ok')]);
    expect(delegationQuality(reviewed)).toBeGreaterThan(0.5);
    const report = workerPerformanceReport(reviewed, 'W-1');
    expect(report?.tier).toBe('strong');
    expect(workerPerformanceReport(reviewed, 'W-9')).toBeNull();
  });

  test('delegation quality credits unreviewed done work uniformly', () => {
    const good = task('T-GOOD', 'W-1', 'done');
    const poor = task('T-POOR', 'W-1', 'done');
    const goodState = staffed([{ ...good, workQuality: 'good' }]);
    const poorState = staffed([{ ...poor, workQuality: 'poor' }]);
    expect(delegationQuality(goodState)).toBe(delegationQuality(poorState));
  });

  test('feedback tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'worker-performance-tools' });
    const session = createSession(run);
    const hired = await invokeTool(session, 'hire_worker', {
      role: 'field',
      skill: 0.8,
      hourlyWageCents: 1800,
    });
    expect(hired.code).toBe('OK');
    const workerId = (hired.data as { id: string }).id;
    const status = await invokeTool(session, 'get_worker_performance', {
      workerId,
    });
    expect(status.code).toBe('OK');
    const data = status.data as { delegationQuality?: number };
    expect(data.delegationQuality).toBe(0.5);
    const coach = await invokeTool(session, 'coach_worker', {
      workerId: 'W-1',
    });
    expect(coach.code).toBe('UNKNOWN_WORKER');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advanceWorkerPerformanceNight).not.toBeAny();
expectTypeOf(coachWorker).not.toBeAny();
expectTypeOf(delegationQuality).not.toBeAny();
expectTypeOf(setAutonomyPolicy).not.toBeAny();
