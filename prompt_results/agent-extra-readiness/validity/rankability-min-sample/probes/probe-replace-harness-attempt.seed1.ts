/** Seed-1 probe: harness-failure replacement lifecycle and whether the replacement can rank. */
import { isRankable, requiresSameSeedReplacement } from '../../../../../src/farmbench/runner/rankability.ts';
import {
  assertSeasonCloseable,
  completeSeasonAttempt,
  failSeasonAttempt,
  planSeasonAttempts,
  replaceHarnessFailedAttempt,
  startSeasonAttempt,
} from '../../../../../src/farmbench/season/manager.ts';

const report: Record<string, unknown> = {};
const seasonId = 'probe-season-seed1';
const planned = planSeasonAttempts({
  seasonId,
  seeds: ['1'],
  modelKeys: ['scripted-farmer'],
  runCount: 1,
});
const failedRunId = planned[0]!.runId;
report.planned = planned;

let live = startSeasonAttempt(planned, failedRunId);
live = failSeasonAttempt(live, failedRunId, 'harness_error', '/tmp/archive-1.json');

// An unreplaced harness failure cannot close.
report.unreplacedClose = (() => {
  try {
    assertSeasonCloseable(live);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
})();

const replacementRunId = `${failedRunId}:replacement`;
let replaced = replaceHarnessFailedAttempt(live, failedRunId, replacementRunId);
const original = replaced.find((attempt) => attempt.runId === failedRunId);
const replacement = replaced.find((attempt) => attempt.runId === replacementRunId);
report.replacement = {
  originalReplacedBy: original?.replacedByRunId,
  replacementStatus: replacement?.status,
  replacementOfRunId: replacement?.replacementOfRunId,
  sameSeed:
    replacement?.seed === original?.seed,
  sameBaseSeed:
    replacement?.baseSeed === original?.baseSeed,
  closeBeforeStart: (() => {
    try {
      assertSeasonCloseable(replaced);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  })(),
};

// Complete the replacement on the same seed: the matrix is closeable.
replaced = startSeasonAttempt(replaced, replacementRunId);
replaced = completeSeasonAttempt(
  replaced,
  replacementRunId,
  '/tmp/archive-1-replacement.json',
);
report.closeAfterReplacement = assertSeasonCloseable(replaced);

// Replacement is rankable; the failed original is not.
const completedManifest = {
  runId: replacementRunId,
  seasonId,
  modelKey: 'scripted-farmer',
  seed: replacement?.seed,
  baseSeed: replacement?.baseSeed,
  outcome: 'completed',
  failureClass: null,
  excludedFromRanking: false,
  score: { outcome: 'completed' },
};
const failedManifest = {
  runId: failedRunId,
  seasonId,
  modelKey: 'scripted-farmer',
  seed: original?.seed,
  baseSeed: original?.baseSeed,
  outcome: 'agent_failure',
  failureClass: 'harness_error',
  excludedFromRanking: true,
  score: { outcome: 'agent_failure' },
};
report.rankability = {
  originalRankable: isRankable(failedManifest),
  replacementRankable: isRankable(completedManifest),
  replacementRequiresReplacement: requiresSameSeedReplacement('harness_error'),
};

// Non-harness failures and double replacements are refused.
report.refusals = {
  replaceNonHarness: (() => {
    let other = startSeasonAttempt(
      planSeasonAttempts({
        seasonId: 'probe-other',
        seeds: ['2'],
        modelKeys: ['scripted-farmer'],
        runCount: 1,
      }),
      'probe-other:scripted-farmer:2:1',
    );
    other = failSeasonAttempt(
      other,
      'probe-other:scripted-farmer:2:1',
      'agent_failure',
      '/tmp/archive-2.json',
    );
    try {
      replaceHarnessFailedAttempt(other, 'probe-other:scripted-farmer:2:1', 'r-x');
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  })(),
  replaceTwice: (() => {
    try {
      replaceHarnessFailedAttempt(replaced, failedRunId, 'r-y');
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  })(),
};

console.log(JSON.stringify(report, null, 2));