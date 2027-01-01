/** Task 09 — seasons never lose evidence: isolation, bounded pool, identity.
 *
 * A harness exception is recorded once as an auditable `harness_error`
 * attempt (never retried), concurrency is bounded by a hard cap, telemetry
 * request IDs are unique across concurrent attempts, and scores do not depend
 * on the pool size.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import type { ProviderAdapter } from '../../../src/farmbench/providers/types.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
} from '../../../src/farmbench/season/manager.ts';
import { orchestrateSeason } from '../../../src/farmbench/season/orchestration.ts';

function attempts(modelKeys: readonly string[], runCount = 1) {
  const commitment = commitSeasonSeedSet({
    seasonId: 'season-concurrency',
    seeds: ['seed-a'],
    committedAtIso: '2026-01-01T00:00:00.000Z',
  });
  return planSeasonAttempts({
    seasonId: commitment.seasonId,
    seeds: commitment.seeds,
    modelKeys,
    runCount,
  });
}

function quiet(): ProviderAdapter {
  return new ScriptedProvider(() => ({ calls: [] }));
}

// @lat: [[unit-season#Season unit tests#season robustness]]
describe('season robustness', () => {
  test('a harness exception is recorded once and never rejects the season', async () => {
    const planned = attempts(['model-ok', 'model-crash']);
    const result = await orchestrateSeason(
      planned,
      (modelKey) => {
        if (modelKey === 'model-crash') {
          throw new Error('adapter construction exploded');
        }
        return quiet();
      },
      {
        maxRoundsPerPhase: 1,
        maxParallelRuns: 2,
        daysPerAttempt: 1,
        preflight: false,
      },
    );
    // The crashed attempt plus its one same-seed replacement.
    expect(result.manifests).toHaveLength(3);
    expect(
      result.attempts.filter((attempt) => attempt.modelKey === 'model-crash'),
    ).toHaveLength(2);
    const crashed = result.manifests.find(
      (manifest) => manifest.modelKey === 'model-crash',
    );
    expect(crashed).toMatchObject({
      failureClass: 'harness_error',
      excludedFromRanking: true,
      harnessError: 'adapter construction exploded',
    });
    expect(crashed?.contentHash).toMatch(/^[0-9a-f]{64}$/);
    const ok = result.manifests.find(
      (manifest) => manifest.modelKey === 'model-ok',
    );
    expect(ok?.failureClass ?? null).toBeNull();
    expect(
      result.attempts.find((attempt) => attempt.modelKey === 'model-crash')
        ?.status,
    ).toBe('failed');
    expect(result.effectiveMaxParallelRuns).toBe(2);
  }, 120_000);

  test('an adapter construction failure aborts at preflight before any attempt', async () => {
    const planned = attempts(['model-ok', 'model-crash']);
    const provider = new ScriptedProvider(() => ({ calls: [] }));
    await expect(
      orchestrateSeason(
        planned,
        (modelKey) => {
          if (modelKey === 'model-crash') {
            throw new Error('adapter construction exploded');
          }
          return provider;
        },
        { maxRoundsPerPhase: 1, maxParallelRuns: 2, daysPerAttempt: 1 },
      ),
    ).rejects.toThrow(/Provider preflight failed before any attempt/);
    expect(provider.invocations).toBe(0);
  }, 120_000);

  test('telemetry request IDs are unique across concurrent attempts', async () => {
    const planned = attempts(['model-a', 'model-b']);
    const started = new Set<string>();
    const finished = new Set<string>();
    const store = {
      beginInferenceRequest: (
        _runId: string,
        requestId: string,
        _startedAt: string,
      ) => {
        expect(started.has(requestId)).toBe(false);
        started.add(requestId);
      },
      finishInferenceRequest: (
        _runId: string,
        requestId: string,
        _completedAt: string,
        status: 'completed' | 'failed',
      ) => {
        expect(status).toBe('completed');
        finished.add(requestId);
      },
    };
    const result = await orchestrateSeason(planned, () => quiet(), {
      maxRoundsPerPhase: 1,
      maxParallelRuns: 2,
      daysPerAttempt: 1,
      telemetry: { runId: 'season-concurrency', store },
    });
    expect(result.manifests).toHaveLength(2);
    expect(started.size).toBeGreaterThan(0);
    expect(finished).toEqual(started);
    for (const requestId of started) {
      expect(requestId).toContain('seed-a');
    }
  }, 120_000);

  test('scores are identical at pool size 1 and 2; oversize settings are capped', async () => {
    const planned = attempts(['model-a', 'model-b']);
    const scoreByRun = async (maxParallelRuns: number) => {
      const result = await orchestrateSeason(planned, () => quiet(), {
        maxRoundsPerPhase: 1,
        maxParallelRuns,
        daysPerAttempt: 1,
      });
      return {
        effective: result.effectiveMaxParallelRuns,
        rows: result.manifests.map((manifest) => ({
          runId: manifest.runId,
          score: manifest.score,
          stateHash: manifest.stateHash,
        })),
      };
    };
    const serial = await scoreByRun(1);
    const parallel = await scoreByRun(2);
    const oversize = await scoreByRun(10_000);
    expect(parallel.rows).toEqual(serial.rows);
    expect(oversize.rows).toEqual(serial.rows);
    expect(serial.effective).toBe(1);
    expect(parallel.effective).toBe(2);
    expect(oversize.effective).toBe(2);
  }, 180_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(commitSeasonSeedSet).not.toBeAny();
expectTypeOf(orchestrateSeason).not.toBeAny();
expectTypeOf(planSeasonAttempts).not.toBeAny();
