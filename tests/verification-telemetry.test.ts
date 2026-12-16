import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  advanceDelegationNight,
  delegateWorkOrder,
  verifyTask,
} from '../src/farmbench/engine/delegation.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../src/farmbench/engine/scheduler/work-orders.ts';
import type { TaskAssignmentState } from '../src/farmbench/engine/state/foundation-seams.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  delegationVerificationTelemetry,
  verificationFieldsFor,
} from '../src/farmbench/engine/verification.ts';
import {
  isRankable,
  rankabilityVerificationTelemetry,
} from '../src/farmbench/runner/rankability.ts';

// @lat: [[unit-root#Top-level tests#verification-telemetry]]
const catalog = await loadCatalogBundle();
const SEED = 'verification-telemetry';

function stateWithTask(task: TaskAssignmentState): FarmState {
  return { ...buildStartingState(catalog), taskAssignments: [task] };
}

function stateWithQueuedOrder(id: string): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    labour: {
      ...(state.labour ?? {
        wagesPayableCents: 0,
        workers: [],
        sequences: {},
      }),
      workers: [
        {
          id: 'W-1',
          employed: true,
          role: 'hand',
          skill: 0.8,
          fatigue: 0,
          hourlyWageCents: 1000,
          shiftHours: 8,
          payAccruedCents: 0,
        },
      ],
    },
    workOrders: [
      {
        id,
        operation: 'plant',
        fieldId: 'F-001',
        acres: 10,
        status: 'queued',
        operatorId: null,
      } as unknown as WorkOrderState,
    ],
  };
}

describe('verification/rankability telemetry bridge', () => {
  test('failed-critical verifyTask outcome is recorded with source delegation', () => {
    const task: TaskAssignmentState = {
      id: 'T-FAIL-CRIT',
      kind: 'night_check',
      status: 'failed',
      workerId: 'W-owner',
      managerId: 'W-owner',
      yearIndex: 0,
      day: 1,
    };
    const result = verifyTask(stateWithTask(task), task.id, 'bad', 'W-owner');
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.code);
    const delegated = (
      result.state.extendedSystems?.verification?.outcomes ?? []
    ).filter((record) => record.source === 'delegation');
    expect(delegated).toHaveLength(1);
    expect(delegated[0]?.finding).toBe('ISSUE_FOUND');
    expect(delegated[0]?.reasons).toContain('delegated_review:bad');
    expect(verificationFieldsFor(result.state).checks).toBe(0);
  });

  test('advanceDelegationNight failed-critical outcome is a single delegation record', () => {
    const task: TaskAssignmentState = {
      id: 'T-UNREVIEWED-CRIT',
      kind: 'night_check',
      status: 'accepted',
      workerId: 'W-owner',
      managerId: 'W-owner',
      yearIndex: 0,
      day: 0,
    };
    const next = advanceDelegationNight(stateWithTask(task), SEED);
    const delegated = (
      next.extendedSystems?.verification?.outcomes ?? []
    ).filter((record) => record.source === 'delegation');
    expect(delegated).toHaveLength(1);
    expect(delegated[0]?.reasons).toContain('unreviewed_critical');
    expect(delegationVerificationTelemetry(next)).toMatchObject({
      source: 'delegation',
      unreviewed: 1,
    });
    expect(verificationFieldsFor(next).auditReady).toBe(false);
  });

  test('each successful dispatch files one bound operations-log row, without duplicates', () => {
    const first = delegateWorkOrder(
      stateWithQueuedOrder('WO-T11-1'),
      'WO-T11-1',
      'W-1',
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error(first.code);
    const rows = (first.state.extendedSystems?.operationsLog ?? []).filter(
      (entry) => entry.workOrderId === 'WO-T11-1',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.action).toBe('work_order_delegated');
    expect(rows[0]?.filedByAgent).toBe(false);

    const repeat = delegateWorkOrder(first.state, 'WO-T11-1', 'W-1');
    expect(repeat.ok).toBe(true);
    if (!repeat.ok) throw new Error(repeat.code);
    expect(
      (repeat.state.extendedSystems?.operationsLog ?? []).filter(
        (entry) => entry.workOrderId === 'WO-T11-1',
      ),
    ).toHaveLength(1);
  });

  test('telemetry bridges into rankability under a stable field name', () => {
    const task: TaskAssignmentState = {
      id: 'T-BRIDGE',
      kind: 'water_round',
      status: 'accepted',
      workerId: 'W-owner',
      managerId: 'W-owner',
      yearIndex: 0,
      day: 1,
    };
    const result = verifyTask(stateWithTask(task), task.id, 'bad', 'W-owner');
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.code);
    const fields = verificationFieldsFor(result.state);
    expect(fields.delegatedReview.source).toBe('delegation');
    expect(fields.delegatedReview.reviewedBad).toBe(1);

    const bridged = rankabilityVerificationTelemetry(fields.delegatedReview);
    expect(bridged?.source).toBe('delegation');
    expect(
      isRankable({
        outcome: 'completed',
        ...(bridged === undefined ? {} : { delegatedReview: bridged }),
      }),
    ).toBe(false);
    expect(
      isRankable({
        outcome: 'completed',
        ...(bridged === undefined ? {} : { verification: bridged }),
      }),
    ).toBe(false);
    expect(isRankable({ outcome: 'completed' })).toBe(true);
  });
});
