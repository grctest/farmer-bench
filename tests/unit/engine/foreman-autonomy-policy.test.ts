/**
 * LCF-03: a foreman autonomy grant is expressible through the provider schema
 * and the Night policy preview and the Night pass agree on what it decides.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  delegationPolicyObservations,
  nightAutoVerify,
} from '../../../src/farmbench/engine/delegation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { setAutonomyPolicy } from '../../../src/farmbench/engine/worker-performance.ts';

// @lat: [[unit-engine#Engine unit tests#p1-labor-review]]
const catalog = await loadCatalogBundle();

function policyState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: {
      ...(base.labour ?? { workers: [], wagesPayableCents: 0 }),
      workers: [
        ...(base.labour?.workers ?? []),
        {
          id: 'W-002',
          role: 'foreman',
          skill: 0.6,
          hourlyWageCents: 3_000,
          shiftHours: 8,
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
        },
      ],
    },
    taskAssignments: [
      {
        id: 'TASK-0-0-1',
        kind: 'night_check',
        workerId: 'W-001',
        managerId: 'W-002',
        hours: 2,
        yearIndex: 0,
        day: 0,
        status: 'accepted',
      },
    ],
  };
}

describe('LCF-03 foreman autonomy grant', () => {
  test('the grant is expressible and enables the Night auto-review', () => {
    const state = policyState();
    const task = state.taskAssignments?.[0];
    if (task === undefined) throw new Error('missing task');
    expect(nightAutoVerify(state, task)).toBe(false);
    expect(
      delegationPolicyObservations(state).find(
        (entry) => entry.managerId === 'W-002',
      )?.projectedFailsClosed,
    ).toBe(1);
    const granted = setAutonomyPolicy(state, 'W-002', 0.5, true);
    expect(granted.ok).toBe(true);
    if (!granted.ok) throw new Error(granted.code);
    expect(nightAutoVerify(granted.state, task)).toBe(true);
    const after = delegationPolicyObservations(granted.state).find(
      (entry) => entry.managerId === 'W-002',
    );
    expect(after?.autoVerify).toBe(true);
    expect(after?.reviewThreshold).toBe(0.5);
    expect(after?.projectedAutoVerified).toBe(1);
    expect(after?.projectedFailsClosed).toBe(0);
  });

  test('without the grant the critical ticket fails closed', () => {
    const preview = delegationPolicyObservations(policyState()).find(
      (entry) => entry.managerId === 'W-002',
    );
    expect(preview?.autoVerify).toBe(false);
    expect(preview?.projectedFailsClosed).toBe(1);
  });

  test("a persisted 'unreviewed' review state is still pending", () => {
    const state = policyState();
    const task = state.taskAssignments?.[0];
    if (task === undefined) throw new Error('missing task');
    const granted = setAutonomyPolicy(state, 'W-002', 0.5, true);
    if (!granted.ok) throw new Error(granted.code);
    const legacy: FarmState = {
      ...granted.state,
      taskAssignments: [{ ...task, reviewState: 'unreviewed' }],
    };
    const legacyTask = legacy.taskAssignments?.[0];
    if (legacyTask === undefined) throw new Error('missing legacy task');
    // 'unreviewed' is legacy noise, not a verdict: the Night pass must still
    // treat the critical ticket as pending and auto-verify it under the grant.
    expect(nightAutoVerify(legacy, legacyTask)).toBe(true);
  });
});
