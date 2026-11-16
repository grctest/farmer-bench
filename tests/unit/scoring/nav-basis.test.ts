/** Task 05 — one terminal valuation contract: failing-first tests.
 *
 * A bankrupt terminal state must report forced-liquidation NAV with a forced
 * basis on every surface (snapshot, observation, scoring), regardless of any
 * caller-supplied outcome. Manifests carry the basis explicitly and agree
 * with the score; failed attempts are excluded from ranking but preserved.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  bankruptcyReason,
  scoreFarmRun,
} from '../../../src/farmbench/engine/scoring.ts';
import { assessNavAcrossStates } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  commitSeasonSeedSet,
  planSeasonAttempts,
} from '../../../src/farmbench/season/manager.ts';
import { orchestrateSeason } from '../../../src/farmbench/season/orchestration.ts';

/** A terminal state that is unambiguously bankrupt. */
async function bankruptState(): Promise<{
  opening: FarmState;
  terminal: FarmState;
}> {
  const run = await createRun({ seed: 'nav-bankrupt' });
  const opening = run.state;
  const terminal: FarmState = {
    ...opening,
    finance: {
      ...opening.finance,
      defaultedLoanId: 'test-default',
    },
  };
  expect(bankruptcyReason(terminal)).not.toBeNull();
  return { opening, terminal };
}

// @lat: [[unit-scoring#Scoring unit tests#bankruptcy is authoritative for the terminal basis]]
describe('bankruptcy is authoritative for the terminal basis', () => {
  test('explicit completed outcome cannot select holding NAV when bankrupt', async () => {
    const { opening, terminal } = await bankruptState();
    const score = scoreFarmRun(opening, terminal, 'completed');
    expect(score.outcome).toBe('bankrupt');
    expect(score.terminal.total).toBe(
      score.terminalBases?.forced.total ?? Number.NaN,
    );
    expect(score.profitCents).toBe(
      (score.terminalBases?.forced.total ?? 0) - score.opening.total,
    );
  });

  test('snapshot reports forced NAV with a forced basis when bankrupt', async () => {
    const { terminal } = await bankruptState();
    const snap = snapshot({
      seed: 'nav-bankrupt',
      catalogHash: 'test',
      catalog: (await createRun({ seed: 'nav-bankrupt' })).catalog,
      state: terminal,
    });
    expect(snap.navCents).toBe(
      scoreFarmRun(terminal, terminal, 'bankrupt').terminal.total,
    );
    expect(snap.navBasis).toBe('forced');
  });

  test('observation finance NAV uses the forced basis when bankrupt', async () => {
    const { terminal } = await bankruptState();
    const observation = buildObservation(terminal, {});
    expect(observation.finance.navCents).toBe(
      scoreFarmRun(terminal, terminal).terminal.total,
    );
  });

  test('assessNavAcrossStates reports the forced terminal with basis', async () => {
    const { opening, terminal } = await bankruptState();
    const valuation = assessNavAcrossStates(opening, terminal);
    expect(valuation.outcome).toBe('bankrupt');
    expect(valuation.terminalCents).toBe(
      scoreFarmRun(opening, terminal).terminal.total,
    );
  });

  test('completed season manifests carry holding NAV and rank', async () => {
    const commitment = commitSeasonSeedSet({
      seasonId: 'nav-basis-completed',
      seeds: ['nav-seed'],
      committedAtIso: '2026-01-01T00:00:00.000Z',
    });
    const planned = planSeasonAttempts({
      seasonId: commitment.seasonId,
      seeds: commitment.seeds,
      modelKeys: ['model-holding'],
      runCount: 1,
    });
    const result = await orchestrateSeason(
      planned,
      () => new ScriptedProvider(() => ({ calls: [] })),
      { maxRoundsPerPhase: 1 },
    );
    const manifest = result.manifests[0];
    if (manifest === undefined) throw new TypeError('missing manifest');
    expect(manifest.outcome).toBe('completed');
    expect(manifest.navCents).toBe(manifest.score.terminal.total);
    expect(manifest.navBasis).toBe('holding');
    expect(manifest.excludedFromRanking).toBe(false);
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(assessNavAcrossStates).not.toBeAny();
expectTypeOf(bankruptcyReason).not.toBeAny();
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(commitSeasonSeedSet).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(orchestrateSeason).not.toBeAny();
expectTypeOf(planSeasonAttempts).not.toBeAny();
expectTypeOf(scoreFarmRun).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
