/** Delegation policy projection: the preview must match the Night pass. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceDelegationNight,
  delegationPolicyObservations,
  nextNightPassClock,
  nightAutoVerify,
  nightOverdue,
  ORG_OWNER_ID,
} from '../../../src/farmbench/engine/delegation.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { TaskAssignmentState } from '../../../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { setAutonomyPolicy } from '../../../src/farmbench/engine/worker-performance.ts';

// @lat: [[unit-engine#Engine unit tests#delegation-policy-projection]]
const catalog = await loadCatalogBundle();
const SEED = 'delegation-policy-projection';

function foreman(id: string): WorkerState {
  return {
    id,
    role: 'foreman',
    skill: 1,
    hourlyWageCents: 1500,
    shiftHours: 10,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
  };
}

function criticalTask(
  id: string,
  managerId: string,
  status: 'accepted' | 'done' = 'accepted',
): TaskAssignmentState {
  return {
    id,
    kind: 'ditch_mowing',
    workerId: 'W-H',
    managerId,
    yearIndex: 0,
    day: 1,
    status,
  };
}

function staffed(tasks: readonly TaskAssignmentState[]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, yearIndex: 0, day: 2 },
    labour: {
      workers: [foreman('W-F')],
      wagesPayableCents: 0,
    },
    taskAssignments: [...tasks],
  };
}

describe('delegation policy projection', () => {
  test('the preview matches what the Night pass decides', () => {
    const state = staffed([criticalTask('TASK-CRIT', 'W-F')]);
    const policy = setAutonomyPolicy(state, 'W-F', 0.4, true);
    expect(policy.ok).toBe(true);
    if (!policy.ok) throw new TypeError('policy failed');
    const task = policy.state.taskAssignments?.[0];
    if (task === undefined) throw new TypeError('task missing');
    expect(nightAutoVerify(policy.state, task)).toBe(true);
    const settled = advanceDelegationNight(policy.state);
    expect(settled.taskAssignments?.[0]?.status).toBe('verified');

    const strict = setAutonomyPolicy(state, 'W-F', 1, true);
    if (!strict.ok) throw new TypeError('policy failed');
    const strictTask = strict.state.taskAssignments?.[0];
    if (strictTask === undefined) throw new TypeError('task missing');
    expect(nightAutoVerify(strict.state, strictTask)).toBe(false);
    const failed = advanceDelegationNight(strict.state);
    expect(failed.taskAssignments?.[0]?.status).toBe('failed');
  });

  test('the owner never auto-verifies and a policy needs a live foreman', () => {
    const state = staffed([criticalTask('TASK-OWNER', ORG_OWNER_ID)]);
    const task = state.taskAssignments?.[0];
    if (task === undefined) throw new TypeError('task missing');
    expect(nightAutoVerify(state, task)).toBe(false);
    const noForeman: FarmState = {
      ...state,
      labour: { workers: [], wagesPayableCents: 0 },
    };
    expect(delegationPolicyObservations(noForeman)).toEqual([]);
  });

  test('the projection publishes policy, spend limit, pending split and outcomes', () => {
    const state = staffed([
      criticalTask('TASK-CRIT', 'W-F'),
      {
        ...criticalTask('TASK-SETTLED', 'W-F', 'done'),
        status: 'verified',
        reviewState: 'reviewed_ok',
        reviewSource: 'auto',
      },
    ]);
    const policy = setAutonomyPolicy(state, 'W-F', 0.4, true);
    if (!policy.ok) throw new TypeError('policy failed');
    const withLimit: FarmState = {
      ...policy.state,
      workerSeams: (policy.state.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-F' ? { ...seam, spendLimitCents: 25_000 } : seam,
      ),
    };
    const rows = delegationPolicyObservations(withLimit);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      managerId: 'W-F',
      reviewThreshold: 0.4,
      autoVerify: true,
      spendLimitCents: 25_000,
      pendingCritical: 1,
      projectedAutoVerified: 1,
      projectedFailsClosed: 0,
      autoVerifiedTaskIds: ['TASK-SETTLED'],
      outcomes: { autoVerified: 1, reviewedOk: 0, reviewedBad: 0 },
    });
    expect(
      buildObservation(withLimit, { seed: SEED }).readiness.delegationPolicies,
    ).toEqual(rows);
  });

  test('a same-day critical ticket projects as pending for tonight', () => {
    // Regression for F1: the Night pass sees the post-advance clock, so a
    // ticket assigned today is overdue tonight even though `day === clock.day`.
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 1 },
      labour: { workers: [foreman('W-F')], wagesPayableCents: 0 },
      taskAssignments: [criticalTask('TASK-TODAY', 'W-F')],
    };
    const rows = delegationPolicyObservations(state);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      managerId: 'W-F',
      pendingCritical: 1,
      projectedFailsClosed: 1,
    });
    const todayTask = state.taskAssignments?.[0];
    if (todayTask === undefined) throw new TypeError('task missing');
    expect(nightOverdue(todayTask, nextNightPassClock(state.clock))).toBe(true);
    // The Night pass (post-advance clock day 2) fails the same ticket.
    const settled = advanceDelegationNight({
      ...state,
      clock: { ...state.clock, day: 2 },
    });
    expect(settled.taskAssignments?.[0]?.status).toBe('failed');
    // Once settled it drops out of the projection.
    expect(delegationPolicyObservations(settled)[0]?.pendingCritical).toBe(0);
  });
});
