# Stage 4 - Failed-attempt handling

If a harness-failed attempt is injected, does it stay excluded, and can it be
replaced into ranking?

## Documented contract

- `lat.md/season-workflows.md#Cost and closure reporting`: "a `harness_error`
  additionally needs a started-or-finished same-seed replacement, which
  `replaceHarnessFailedAttempt` creates only for an *archived* harness failure
  and never changes the seed."
- `lat.md/scoring.md#Failure attribution`: only `harness_error` triggers a
  same-seed replacement; a context overflow is excluded without consuming a
  replacement slot.
- `lat.md/validity-evidence.md#Errata and retention`:
  `retention.ts#assertReplacementOnlyForHarnessError` allows replacement only
  for a failed attempt with `failureClass === 'harness_error'`, on the same
  seed, linked by `replacementOfRunId`, with original evidence retained.

## Static injection trace

A harness crash in `src/farmbench/season/attempt.ts#executeAttempt` is thrown
as `AttemptHarnessFailure` (823-827); `season/orchestration.ts#orchestrateSeason`
records it once (434-457) and builds a manifest through
`attempt.ts#recordHarnessFailure`, giving `outcome: 'agent_failure'`,
`failureClass: 'harness_error'`, `excludedFromRanking: true`. The manifest is
sealed and written. `season/reports.ts#buildSeasonLeaderboard` filters it out.
`#seasonErrataAnnotations` (419-444) then labels it
`unreplaced-harness-error`, and `#writeSeasonReport` -> `#assertReplacementEvidence`
(624-716) validates only replacement chains that already exist.

## What works

- The failed attempt is preserved and excluded; it cannot rank through
  `isRankable` because `failureClass` is set.
- `season/manager.ts#replaceHarnessFailedAttempt` (280-338) is a careful
  validator: it refuses a non-harness failure, an unarchived failure, a second
  replacement, a duplicate replacement id, and it copies the original
  `seed`/`baseSeed`/`seedIndex`/`runNumber` into the new declared attempt.
- `#assertSeasonCloseable` (374-431) re-checks model key, seed equality and
  the `replacementOfRunId` link, and refuses a still-`declared` replacement.

## What is broken

- **RB-01 (High).** The replacement loop is not wired in the shipped path.
  `replaceHarnessFailedAttempt` has no production caller (grep: only
  `season/manager.ts`, `public/ops-season.ts`, and a unit test). The close
  check `assertSeasonCloseable` is only reached from
  `orchestration.ts#closeSeasonArchiveContent` (557-580), which runs only when
  `OrchestrationOptions.archiveContentReader` is supplied (orchestration.ts:176,
  531-533); no caller sets it, and `season/cli.ts` never does. So the
  documented "harness error needs a replacement" guarantee is never enforced
  by `farmbench season`, and the CLI offers no command to create the
  replacement. A harness failure is simply excluded (or, with the default
  1-run season, later fails the small-sample report gate).
- **RB-02 (High).** The V2 gate's replacement check cannot see a real harness
  failure. `src/farmbench/validity/gates.ts#evaluateOutcomes` (838-878) calls
  `requiresSameSeedReplacement(outcome.status)` and ignores
  `OutcomeHandlingEvidence.failureClass` (declared at gates.ts:108, documented
  as "Classified failure carried from the attempt manifest"). A
  manifest-derived row for a harness crash has `status: 'agent_failure'`
  (see `attempt.ts#recordHarnessFailure` and `DAY_OUTCOME_TO_FARM_OUTCOME`), so
  `requiresSameSeedReplacement` is false and no replacement is demanded.
  `RunOutcomeStatus` includes `'harness_error'`, but no `FarmOutcome` value
  does, so that branch is unreachable from attempt evidence.
- **RB-13 (Low).** `validity/retention.ts#assertReplacementChain` (99-110)
  calls `assertReplacementOnlyForHarnessError` with
  `sameSeed: failed.seasonId === replacement.seasonId`. The helper's contract
  is "same seed". `season/reports.ts#assertReplacementEvidence` compensates
  with its own `failed.seed !== replacement.seed` check (712-714), but the
  exported retention helper alone would accept two different seeds in one
  season.

## Fix

1. In `orchestrateSeason`, after the worker loop, declare a same-seed
   replacement for every archived `harness_error` (reusing
   `replaceHarnessFailedAttempt`) and re-run those attempts, or expose
   `farmbench season replace --season <id> --failed <runId>` and require it
   before close. Call `assertSeasonCloseable(live)` unconditionally before
   writing the manifest, not only in the archive-content branch.
2. `gates.ts#evaluateOutcomes`: use
   `requiresSameSeedReplacement(outcome.failureClass ?? outcome.status)` and
   derive `excluded` from `shouldExcludeFromRanking({ outcome: status,
   failureClass })`; add a verifier that re-reads the manifest instead of
   trusting `replacementSeedSame`.
3. Give `RetainedEvidenceRecord` a `seed` field and compare seeds inside
   `assertReplacementChain`.
