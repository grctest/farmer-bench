# Stage 2 - Outcome classification

From fixed-seed runs, are outcomes classified as rankable or not through the
exposed helpers?

## Documented contract

- `lat.md/scoring.md#Rankability and validity gates`: "`isRankable` simply
  negates `shouldExcludeFromRanking`, which excludes on an explicit flag, any
  failure class, delegated task-review telemetry ... or any outcome outside
  `completed`/`bankrupt`."
- `lat.md/scoring.md#Failure attribution`: `seasonFailureClass` preserves
  `context_overflow` as its own class; `completed` and `bankrupt` return
  `null`; everything else falls through to `classifyFailure`. Only
  `harness_error` triggers same-seed replacement.

## What the code does

- `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES` is
  `new Set(['completed', 'bankrupt'])`.
- `#shouldExcludeFromRanking` (rankability.ts:71-85) excludes on
  `excludedFromRanking === true`, any non-null `failureClass`, a delegated
  review consequence, then `outcome !== undefined && !RANKABLE_OUTCOMES.has(outcome)`.
  `#isRankable` (88-90) negates it.
- `src/farmbench/season/attempt.ts#executeAttempt` builds the manifest:
  `seasonFailureClass(outcome, failureClass)` (attempt.ts:633),
  `excludedFromRanking: shouldExcludeFromRanking({ outcome: score.outcome, failureClass: failure })`
  (656-659). `#DAY_OUTCOME_TO_FARM_OUTCOME` (162-170) maps
  `context_overflow` and `agent_failure` to `agent_failure`.
- `#recordHarnessFailure` (236-294) scores the unchanged opening as
  `agent_failure` and writes `failureClass: 'harness_error'`,
  `excludedFromRanking: true`.
- Live consumers: `season/reports.ts#buildSeasonLeaderboard` /
  `#buildSeasonReport`, `season/orchestration.ts#medianNavByModel`,
  `season/human-baseline.ts`, `runner/results.ts#buildLeaderboard`,
  `validity/gates.ts#evaluateOutcomes`, `_elysia/app/src/routes/runs.ts`,
  `_elysia/app/src/sessions/leaderboard.ts`.

## What works

The classification of a normal attempt is correct and closed by type: a clean
completed or bankrupt attempt is rankable; a harness error, context overflow,
round-budget stop, provider failure or interrupted run is excluded through
`failureClass` even if its farm outcome happens to be `completed`. A bankrupt
terminal state is authoritative through `scoring.ts#bankruptcyReason`, so it
ranks on the forced basis. The manifest carries the exclusion flag in its
content hash (`season/manifests.ts#SCORED_ATTEMPT_FIELDS`).

## What is broken

- **RB-07 (Medium).** `shouldExcludeFromRanking` fails open on a record with no
  outcome. `RankabilityRecord.outcome` and `score.outcome` are optional
  (rankability.ts:38-45), and line 84 returns `false` when both are absent, so
  `isRankable({})` is `true`. The documented rule is "only clean completed and
  bankrupt outcomes rank". `scoreFarmRun` also defaults an unknown day outcome
  to `completed` (`src/farmbench/engine/scoring.ts:1300`), which compounds the
  same fail-open at the source.
- **RB-08 (Medium).** `RANKABLE_OUTCOMES` is an exported mutable `Set`. Any
  consumer can `.add('agent_failure')` and change the canonical predicate for
  every later caller in the process; nothing freezes it. It is re-exported
  through `public/ops-runner.ts`.
- **RB-09 (Medium).** The delegated-review exclusion cannot fire on real
  evidence. `rankability.ts#RankabilityRecord.delegatedReview`/`verification`
  has no carrier: neither `season/orchestration.ts#AttemptManifest` nor
  `runner/results.ts#RunResultRecordSchema` has such a field.
  `engine/verification.ts#verificationFieldsFor` computes a
  `delegatedReview` object, but it is a field-report read model, not a ranking
  input. So `UNVERIFIED_DELEGATED_WORK` is reachable only by hand-calling
  `isRankable` with a synthetic object.

## Fix

1. `rankability.ts#shouldExcludeFromRanking`: `const outcome =
   record.outcome ?? record.score?.outcome; return outcome === undefined ||
   !RANKABLE_OUTCOMES.has(outcome);` (or make "unclassified" an explicit
   caller option). In `scoring.ts#scoreFarmRun` reject an unmapped day outcome
   instead of defaulting to `completed`.
2. Replace the exported `Set` with `readonly RankableOutcome[]` plus a private
   frozen set and an exported `isRankableOutcome(value)` function.
3. Thread `verificationFieldsFor(state).delegatedReview` into the attempt
   manifest and result card (and its seal), or remove the delegated-review
   branch from the canonical predicate so the documented rule matches code.
