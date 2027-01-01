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
  recordVerificationOutcome,
  verificationFieldsFor,
} from '../src/farmbench/engine/verification.ts';
import { ScriptedProvider } from '../src/farmbench/providers/scripted.ts';
import {
  isRankable,
  rankabilityVerificationTelemetry,
  shouldExcludeFromRanking,
} from '../src/farmbench/runner/rankability.ts';
import { DEFAULT_STANCE } from '../src/farmbench/runner/stance.ts';
import { executeAttempt } from '../src/farmbench/season/attempt.ts';
import type { SeasonModelAttempt } from '../src/farmbench/season/manager.ts';
import type { AttemptManifest } from '../src/farmbench/season/orchestration.ts';
import {
  buildSeasonLeaderboard,
  manifestsToResultRecords,
} from '../src/farmbench/season/reports.ts';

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
    workerSeams: [{ workerId: 'W-1', spendLimitCents: 10_000_000 }],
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

function stateWithHaulOrder(id: string): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    workOrders: [
      {
        id,
        operation: 'haul',
        fieldId: 'F-001',
        acres: 10,
        status: 'active',
        operatorId: 'W-1',
        machineId: 'M-1',
      } as unknown as WorkOrderState,
    ],
  };
}

describe('delegated review telemetry wiring', () => {
  test('a same-day re-review supersedes the prior delegation verdict (LCF-07)', () => {
    const state = stateWithHaulOrder('WO-HAUL-REEV');
    const first = verifyTask(state, 'WO-HAUL-REEV', 'bad', 'W-owner');
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error(first.code);
    expect(delegationVerificationTelemetry(first.state)).toMatchObject({
      reviewedBad: 1,
      verified: 0,
    });
    const second = verifyTask(first.state, 'WO-HAUL-REEV', 'ok', 'W-owner');
    expect(second.ok).toBe(true);
    if (!second.ok) throw new Error(second.code);
    expect(delegationVerificationTelemetry(second.state)).toEqual({
      source: 'delegation',
      verified: 1,
      reviewedBad: 0,
      unreviewed: 0,
    });
    const delegated = (
      second.state.extendedSystems?.verification?.outcomes ?? []
    ).filter((record) => record.source === 'delegation');
    expect(delegated).toHaveLength(1);
    expect(delegated[0]?.finding).toBe('PASS');
  });

  test('non-delegation calibration checks still dedupe on the same day', () => {
    const state = buildStartingState(catalog);
    const first = recordVerificationOutcome(
      state,
      'calibration_check',
      { finding: 'PASS', reasons: [], reworkHours: 0 },
      'WO-DEDUPE',
    );
    const second = recordVerificationOutcome(
      first,
      'calibration_check',
      { finding: 'ISSUE_FOUND', reasons: ['duplicate'], reworkHours: 1 },
      'WO-DEDUPE',
    );
    expect(second).toBe(first);
    expect(first.extendedSystems?.verification?.outcomes).toHaveLength(1);
  });

  test('delegation telemetry excludes a completed attempt from ranking (D-01)', () => {
    const state = stateWithHaulOrder('WO-HAUL-RANK');
    const review = verifyTask(state, 'WO-HAUL-RANK', 'bad', 'W-owner');
    expect(review.ok).toBe(true);
    if (!review.ok) throw new Error(review.code);
    const delegatedReview = rankabilityVerificationTelemetry(
      delegationVerificationTelemetry(review.state),
    );
    expect(delegatedReview?.reviewedBad).toBe(1);
    const excluded = manifestWith({
      excludedFromRanking: shouldExcludeFromRanking({
        outcome: 'completed',
        delegatedReview,
      }),
      ...(delegatedReview === undefined ? {} : { delegatedReview }),
    });
    expect(excluded.excludedFromRanking).toBe(true);
    const tied = manifestsToResultRecords([excluded]);
    expect(tied[0]?.delegatedReview).toEqual(delegatedReview);
    expect(isRankable(tied[0] ?? {})).toBe(false);
    expect(() => buildSeasonLeaderboard([excluded])).toThrow(RangeError);

    const clean = manifestWith({
      delegatedReview: {
        source: 'delegation',
        verified: 0,
        reviewedBad: 0,
        unreviewed: 0,
      },
    });
    expect(clean.excludedFromRanking).toBe(false);
    const cleanRecord = manifestsToResultRecords([clean])[0];
    expect(isRankable(cleanRecord ?? {})).toBe(true);
    expect(() => buildSeasonLeaderboard([clean])).not.toThrow();
  });

  test('a live attempt manifest carries delegatedReview (D-01)', async () => {
    const attempt: SeasonModelAttempt = {
      runId: 'delegation-attempt-d01',
      seasonId: 'season-d01',
      modelKey: 'scripted-model',
      seed: 'd01-seed',
      seedIndex: 0,
      runNumber: 1,
      status: 'declared',
    };
    const adapter = new ScriptedProvider([
      {
        calls: [
          {
            name: 'hire_worker',
            args: { workerId: 'W-F1', role: 'foreman', skill: 1 },
          },
          {
            name: 'assign_task',
            args: {
              kind: 'water_round',
              workerId: 'W-F1',
              targetId: 'F-001',
              hours: 1,
              instructionText: 'Run the water round on F-001 before noon today',
            },
          },
          {
            name: 'verify_task',
            args: { taskId: 'TASK-0-1-1', outcome: 'bad' },
          },
        ],
      },
    ]);
    const result = await executeAttempt(
      attempt,
      adapter,
      { maxRoundsPerPhase: 4 },
      1,
      catalog,
    );
    expect(result.manifest.delegatedReview).toMatchObject({
      source: 'delegation',
      reviewedBad: 1,
    });
    expect(result.manifest.excludedFromRanking).toBe(true);
  }, 60_000);
});

function scoreBreakdown(total: number) {
  const nav = {
    cash: total,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
  return {
    opening: nav,
    terminal: nav,
    openingBases: { holding: nav, forced: nav },
    terminalBases: { holding: nav, forced: nav },
    profitCents: 0,
    profitable: false,
    outcome: 'completed' as const,
  };
}

function manifestWith(
  overrides: Partial<AttemptManifest> = {},
): AttemptManifest {
  const score = scoreBreakdown(1000);
  return {
    runId: 'run-telemetry',
    seasonId: 'season-telemetry',
    provider: 'mock',
    modelKey: 'model-telemetry',
    seed: 'seed-telemetry',
    outcome: 'completed',
    failureClass: null,
    score,
    navCents: score.terminal.total,
    navBasis: 'holding',
    excludedFromRanking: false,
    openingNavCents: score.opening.total,
    stateHash: 'state-telemetry',
    transcriptRounds: 1,
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    latencyMs: 1,
    stance: DEFAULT_STANCE,
    inspectionProbability: 0.25,
    contextSource: 'default',
    contextTokens: null,
    promptTemplateHash: 'prompt-telemetry',
    noActionResponses: 0,
    malformedResponses: 0,
    modelSettings: { toolMode: 'session' },
    ...overrides,
  };
}
