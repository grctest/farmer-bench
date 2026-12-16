/** Task-assignment bound: typed tool rejection and Night retirement (NEW-01). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { FarmBenchValidationError } from '../../../src/farmbench/core/errors.ts';
import { advanceDelegationNight } from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  FOUNDATION_BOUNDS,
  type TaskAssignmentState,
} from '../../../src/farmbench/engine/state/foundation-seams.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  appendTaskAssignment,
  nextTaskId,
  retireSettledTaskAssignments,
  TASK_ASSIGNMENT_RETENTION_LIMIT,
} from '../../../src/farmbench/engine/task-assignments.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-task-bound]]
const catalog = await loadCatalogBundle();

function ticket(
  sequence: number,
  day: number,
  overrides: Partial<TaskAssignmentState> = {},
): TaskAssignmentState {
  return {
    id: `TASK-0-${day}-${sequence}`,
    kind: 'water_round',
    yearIndex: 0,
    day,
    ...overrides,
  };
}

function ledger(
  size: number,
  day: number,
  overrides: Partial<TaskAssignmentState> = {},
): TaskAssignmentState[] {
  return Array.from({ length: size }, (_, index) =>
    ticket(index + 1, day, overrides),
  );
}

function heldWorker(id: string, withheldPayCents: number): WorkerState {
  return {
    id,
    role: 'operator',
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    withheldPayCents,
  };
}

describe('task-assignment bound', () => {
  test('assigning past the bound returns VALIDATION_ERROR and leaves state unchanged', async () => {
    const run = await createRun({ seed: 'task-bound-tool' });
    const session = createSession(run);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hire.code).toBe('OK');
    const workerId = (hire.data as { id: string }).id;
    const full = ledger(FOUNDATION_BOUNDS.maxTaskAssignments, 1, {
      workerId,
      status: 'accepted',
    });
    session.run = {
      ...session.run,
      state: { ...session.run.state, taskAssignments: full },
    };
    const auditCount = session.run.state.instructionAudits?.length ?? 0;

    const rejected = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      hours: 1,
      targetId: 'F-001',
      stopRule: 'stop if flooded',
      instructionText: 'Water F-001 before noon and stop if flooded',
    });

    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(
      (rejected.data as Record<string, unknown>)['harness'],
    ).toBeUndefined();
    expect(session.run.state.taskAssignments).toBe(full);
    expect(session.run.state.taskAssignments).toHaveLength(
      FOUNDATION_BOUNDS.maxTaskAssignments,
    );
    expect(session.run.state.instructionAudits?.length ?? 0).toBe(auditCount);
  });

  test('the engine rejects the over-bound append as validation, not a harness fault', () => {
    const state = {
      ...buildStartingState(catalog),
      taskAssignments: ledger(FOUNDATION_BOUNDS.maxTaskAssignments, 1, {
        status: 'accepted',
      }),
    };
    expect(() =>
      appendTaskAssignment(
        state,
        ticket(FOUNDATION_BOUNDS.maxTaskAssignments + 1, 1, {
          status: 'accepted',
        }),
      ),
    ).toThrow(FarmBenchValidationError);
  });

  test('Night retires settled old tickets so capacity is reusable', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 5 },
      taskAssignments: [
        ...ledger(FOUNDATION_BOUNDS.maxTaskAssignments, 1, {
          status: 'verified',
          reviewState: 'reviewed_ok',
        }),
        ticket(1, 5, { status: 'accepted' }),
      ],
    };

    const next = advanceDelegationNight(state, 'task-bound-retire');

    expect(next.taskAssignments?.length).toBeLessThanOrEqual(
      TASK_ASSIGNMENT_RETENTION_LIMIT,
    );
    const ids = (next.taskAssignments ?? []).map((task) => task.id);
    // Oldest settled history retired; newest history and today's work kept.
    expect(ids).not.toContain('TASK-0-1-1');
    expect(ids).toContain('TASK-0-1-120');
    expect(ids).toContain('TASK-0-5-1');
    expect(new Set(ids).size).toBe(ids.length);

    const appended = appendTaskAssignment(next, {
      ...ticket(1, 5, { status: 'accepted' }),
      id: nextTaskId(next),
    });
    expect(appended.taskAssignments).toHaveLength(
      (next.taskAssignments?.length ?? 0) + 1,
    );
  });

  test('retirement keeps tickets that still back a review or withheld pay', () => {
    const failed = ticket(1, 1, {
      status: 'failed',
      workerId: 'W-held',
    });
    const badReview = ticket(2, 1, {
      status: 'verified',
      reviewState: 'reviewed_bad',
      workerId: 'W-held',
    });
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 5 },
      labour: {
        workers: [heldWorker('W-held', 5000)],
        wagesPayableCents: 0,
      },
      taskAssignments: [
        failed,
        badReview,
        ...ledger(FOUNDATION_BOUNDS.maxTaskAssignments - 2, 1).map(
          (task, index) => ({
            ...task,
            id: `TASK-0-1-${index + 3}`,
          }),
        ),
      ],
    };

    const next = retireSettledTaskAssignments(state);
    const ids = (next.taskAssignments ?? []).map((task) => task.id);

    expect(ids).toContain(failed.id);
    expect(ids).toContain(badReview.id);
    expect(next.taskAssignments?.length).toBeLessThanOrEqual(
      TASK_ASSIGNMENT_RETENTION_LIMIT,
    );
  });

  test('nextTaskId does not reuse a sequence left by a retired ticket', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 3 },
      taskAssignments: [ticket(1, 3), ticket(3, 3)],
    };
    expect(nextTaskId(state)).toBe('TASK-0-3-4');
  });

  test('the state invariant still rejects a hand-crafted over-bound ledger', () => {
    const overBound = {
      ...buildStartingState(catalog),
      taskAssignments: ledger(FOUNDATION_BOUNDS.maxTaskAssignments + 1, 1, {
        status: 'accepted',
      }),
    };
    expect(() => assertStateInvariants(overBound)).toThrow(/bounded array/);
  });
});
