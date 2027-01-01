/** Season manager. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  archiveSeasonAttempt,
  assertCommonSeasonSeedSet,
  assertSeasonCloseable,
  commitSeasonSeedSet,
  completeSeasonAttempt,
  failSeasonAttempt,
  planSeasonAttempts,
  replaceHarnessFailedAttempt,
  seasonArchiveContentHash,
  startSeasonAttempt,
} from '../../../src/farmbench/season/manager.ts';

/** Seeded attempts. */
function seededAttempts() {
  const commitment = commitSeasonSeedSet({
    seasonId: 'season-1',
    seeds: ['seed-a', 'seed-b'],
    committedAtIso: '2026-01-01T00:00:00.000Z',
  });
  const attempts = planSeasonAttempts({
    seasonId: commitment.seasonId,
    seeds: commitment.seeds,
    modelKeys: ['model-a', 'model-b'],
    runCount: 3,
  });
  return { commitment, attempts };
}

// @lat: [[unit-season#Season unit tests#season manager]]
describe('season manager', () => {
  test('commits a seed set and expands the declared matrix deterministically', () => {
    const { commitment, attempts } = seededAttempts();
    expect(commitment.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(attempts).toHaveLength(12);
    expect(attempts[0]).toMatchObject({
      runId: 'season-1:model-a:seed-a:1',
      seedIndex: 0,
      runNumber: 1,
      status: 'declared',
    });
    expect(() =>
      assertCommonSeasonSeedSet(commitment.seeds, ['seed-b', 'seed-a']),
    ).toThrow(/cannot reseed/);
    expect(() =>
      commitSeasonSeedSet({
        seasonId: 'season-1',
        seeds: ['seed-a', 'seed-a'],
        committedAtIso: '2026-01-01T00:00:00.000Z',
      }),
    ).toThrow(/duplicate seed/);
  });

  test('moves attempts forward and refuses restarts or silent resumes', () => {
    const { attempts } = seededAttempts();
    const runId = attempts[0]?.runId;
    if (runId === undefined) throw new Error('missing attempt');
    const started = startSeasonAttempt(attempts, runId);
    expect(started[0]?.status).toBe('started');
    expect(() => startSeasonAttempt(started, runId)).toThrow(/cannot start/);
    const completed = completeSeasonAttempt(started, runId, 'archive-1');
    expect(completed[0]).toMatchObject({
      status: 'completed',
      archivePath: 'archive-1',
    });
    expect(() => completeSeasonAttempt(completed, runId, 'archive-1')).toThrow(
      /cannot complete/,
    );
    const completedAttempt = completed[0];
    if (completedAttempt === undefined) throw new Error('missing completion');
    const summary = assertSeasonCloseable([completedAttempt]);
    expect(summary).toMatchObject({
      completed: 1,
      failed: 0,
      replaced: 0,
      archived: 1,
    });
    // Sealed content binding: paths hash without a reader; content hashes
    // with one.
    expect(summary.archiveContentHashes[runId]).toBeDefined();
    expect(typeof summary.archiveSeal).toBe('string');
    const sealed = assertSeasonCloseable(
      [completedAttempt],
      (archivePath) => `content-of:${archivePath}`,
    );
    expect(sealed.archiveContentHashes[runId]).toBe(
      seasonArchiveContentHash('content-of:archive-1'),
    );
    expect(sealed.archiveSeal).not.toBe(summary.archiveSeal);
    // Archive existence is verified when a verifier is supplied, so a dangling
    // path no longer satisfies closure.
    expect(
      assertSeasonCloseable([completedAttempt], undefined, () => true),
    ).toMatchObject({ archived: 1 });
    expect(() =>
      assertSeasonCloseable([completedAttempt], undefined, () => false),
    ).toThrow(/archive archive-1 does not exist/);
  });

  test('replaces only archived harness failures on the same seed', () => {
    const { attempts } = seededAttempts();
    const failedId = attempts[0]?.runId;
    if (failedId === undefined) throw new Error('missing attempt');
    let live = startSeasonAttempt(attempts, failedId);
    live = failSeasonAttempt(live, failedId, 'harness_error', 'archive-fail');
    expect(() =>
      replaceHarnessFailedAttempt(live, failedId, 'replacement-1'),
    ).not.toThrow();
    live = replaceHarnessFailedAttempt(live, failedId, 'replacement-1');
    const replacement = live.find(
      (attempt) => attempt.runId === 'replacement-1',
    );
    expect(replacement).toMatchObject({
      seed: 'seed-a',
      modelKey: 'model-a',
      replacementOfRunId: failedId,
      status: 'declared',
    });
    live = startSeasonAttempt(live, 'replacement-1');
    live = completeSeasonAttempt(live, 'replacement-1', 'archive-replacement');
    const summary = assertSeasonCloseable(
      live.filter(
        (attempt) =>
          attempt.runId === failedId || attempt.runId === 'replacement-1',
      ),
    );
    expect(summary.replaced).toBe(1);
    expect(summary.failed).toBe(1);
  });

  test('refuses to replace provider failures or unarchived attempts', () => {
    const { attempts } = seededAttempts();
    const failedId = attempts[0]?.runId;
    if (failedId === undefined) throw new Error('missing attempt');
    const started = startSeasonAttempt(attempts, failedId);
    const providerFailure = failSeasonAttempt(
      started,
      failedId,
      'provider_failure',
      'archive-provider',
    );
    expect(() =>
      replaceHarnessFailedAttempt(providerFailure, failedId, 'replacement-2'),
    ).toThrow(/Only an archived harness_error/);

    const archived = archiveSeasonAttempt(attempts, failedId, 'archive-only');
    const archivedAttempt = archived[0];
    if (archivedAttempt === undefined) throw new Error('missing archive');
    expect(() => assertSeasonCloseable([archivedAttempt])).toThrow(
      /cannot close from status declared/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(archiveSeasonAttempt).not.toBeAny();
expectTypeOf(assertCommonSeasonSeedSet).not.toBeAny();
expectTypeOf(assertSeasonCloseable).not.toBeAny();
expectTypeOf(commitSeasonSeedSet).not.toBeAny();
expectTypeOf(completeSeasonAttempt).not.toBeAny();
expectTypeOf(failSeasonAttempt).not.toBeAny();
expectTypeOf(planSeasonAttempts).not.toBeAny();
expectTypeOf(replaceHarnessFailedAttempt).not.toBeAny();
expectTypeOf(seasonArchiveContentHash).not.toBeAny();
expectTypeOf(startSeasonAttempt).not.toBeAny();
