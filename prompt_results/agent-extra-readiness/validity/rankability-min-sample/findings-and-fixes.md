# Findings and fixes

Severity-ranked findings for the rankability and minimum-sample lens.
Re-derived on 2026-12-29 from the current tree and fixed-seed `--seed 1`
probes. Evidence classes: `source-verified`, `runtime-probed`, `docs-verified`.

## F1 — P0: every real score card fails validation (no run can rank)

**Where**
- `src/farmbench/engine/scoring.ts:105,107` declares
  `fieldTileNavCents` and `npcCapacityAdjustmentCents` on `NavBreakdown`, and
  `scoreFarmRun` emits them (`scoring.ts:883-891,1049-1104`).
- `src/farmbench/runner/results.ts:94-127` `NavBreakdownSchema`
  (`additionalProperties: false`) omits both fields.

**Live-caller chain**
`season/attempt.ts:executeAttempt` → `persistence/run-manager.ts:finishManagedRun`
→ `persistManagedRunResult` → `createRunResultRecord` (`results.ts:422`) →
`validateRunResultRecord` (`results.ts:469`) → `validateRunResultSchema` fails
→ attempt is recorded via `recordHarnessFailure` as
`outcome: agent_failure`, `failureClass: harness_error`,
`excludedFromRanking: true`. The same failure hits
`season/reports.ts#manifestsToResultRecords` → `buildSeasonLeaderboard`.

**Evidence**
- `probes/probe-result-card-schema.seed1.out`: `createRun({seed:'1'})` →
  `scoreFarmRun` → `createRunResultRecord` throws
  `Invalid run result record: /score/opening must NOT have additional
  properties; ...` (12 occurrences across opening/terminal/openingBases/
  terminalBases).
- `probes/probe-season-cli.seed1.out` and
  `probes/probe-season-year.seed1.out`: every attempt (original and
  `:replacement`) is `harness_error`, `simulatedDays: null`, zero transcript
  rounds; the season report build fails with the same message.

**Fix**
Add the two optional buckets to `NavBreakdownSchema` in
`src/farmbench/runner/results.ts` (matching the engine type):

```ts
fieldTileNavCents: Type.Optional(MoneySchema),
npcCapacityAdjustmentCents: Type.Optional(MoneySchema),
```

Add a unit regression in `tests/unit/runner/` that builds a score with
`scoreFarmRun(createRun({seed:'1'}).state, ...)` and asserts
`createRunResultRecord` succeeds. Do not filter the fields before validation —
the schema must match the engine's published `NavBreakdown`.

---

## F2 — P1: season evidence aborts with ENOENT when `results/` is absent

**Where**
- `src/farmbench/runner/results.ts#loadRunResultRecords` (line 997) calls
  `readdir(root, { withFileTypes: true })` at line 1005 with no ENOENT guard.
- `src/farmbench/season/cli.ts:298` calls it unconditionally before building
  validity evidence.
- `src/farmbench/season/cli.ts:536` calls it in the `season evidence` command too.

**Live-caller chain**
`cli.ts#runSeasonCli` → `loadRunResultRecords(dataDir, seasonId)`. If the data
dir is fresh (or every attempt failed before writing a card, as F1 causes),
`results/` does not exist and the whole season command aborts with
`Season validity evidence failed: ENOENT: no such file or directory, scandir
'<data>/results'` before writing `report.json` or `validity.json`.

**Evidence**
- `probes/probe-season-cli.seed1.out` (first season on a fresh
  `FARMBENCH_DATA_DIR`): exit 1 with the ENOENT message.
- `probes/probe-season-year.seed1.out`: with `--allow-small-sample` the
  evidence step is skipped, and the failure moves to `buildSeasonReport` (F1).

**Fix**
In `loadRunResultRecords`, catch ENOENT from `readdir(root)` and return `[]`
(or wrap the season CLI call so an absent results directory is treated as "no
saved cards", letting V3 fail closed with a gate message). Add a unit test for
a missing `results/` directory.

---

## F3 — P1: replicates on one committed seed collapse to one sample

**Where**
- `src/farmbench/season/manager.ts#planSeasonAttempts` (line 124) sets
  `baseSeed: seed` for every replicate while `seed` is
  `effectiveSeedFor(seed, runNumber)` (`1`, `1:replicate:2`, ...).
- `src/farmbench/runner/results.ts#buildLeaderboard` computes
  `rankedSampleCount` as
  `new Set(group.map((record) => record.baseSeed ?? record.runId)).size`
  (lines 1270-1272).
- `src/farmbench/season/manager.ts#resolveSeasonRunCount` (line 40) tells the
  operator "pass --runs 5 for a publishable season".

**Evidence**
`probes/probe-leaderboard-min-sample.seed1.out` → `fiveRunsOneSeed`:
`planSeasonAttempts({seeds:['1'], runCount:5})` yields
`plannedBaseSeeds: ["1","1","1","1","1"]` and distinct effective seeds; the
board reports `runCount: 5` but `smallSample: true` and publication throws
`Cannot publish a leaderboard with fewer than 5 ranked attempts per model`.
With five distinct base seeds the same board publishes.

**Fix**
Choose one sample identity:
- carry the effective `seed` onto `RunResultRecord` (it exists on
  `AttemptManifest`) and compute `rankedSampleCount` from
  `record.seed ?? record.runId`; a same-seed replacement still shares `seed`
  with its original (collapsed), while a replicate has a distinct effective
  seed (counted); or
- keep `baseSeed` as the dedupe key only for replacement runs (dedupe by
  `replacementOfRunId`/suffix rather than `baseSeed`).

Update `resolveSeasonRunCount`'s guidance and `docs`/`lat.md` to state the unit
of a sample. Add a test: one seed × 5 replicates publishes; one seed × 1 run +
4 same-seed replacement retries does not.

---

## F4 — P1: season release report never evaluates V10

**Where**
- `src/farmbench/validity/gates.ts:669` only emits the V10 gate when
  `evidence.v10 !== undefined`.
- `src/farmbench/season/cli.ts:297-350` calls
  `validityReleaseReport({ ...supplied, v3, v6, v7 }, production.verifiers)`
  and never sets `v10`; `season/reports.ts#collectSeasonEvidence` returns only
  archives/exploits/dominance.

**Evidence**
`probes/probe-leaderboard-min-sample.seed1.out` → `v10Gate.absentFromSeasonReleaseEvidence: null`
(no V10 result when `evaluateValidityGates` is called with the same evidence
shape the season CLI supplies). The small-sample block in the season CLI comes
from `buildSeasonReport(... publication:true)` throwing, which emits
`kind: season_report_failed` rather than a gate verdict.

**Fix**
Compute the minimum ranked sample per model from `result.manifests` (distinct
effective seeds, F3) and pass `v10: { rankedAttemptCount }` plus
`verifyRankedAttemptCount` into `validityReleaseReport` in
`season/cli.ts`. Then a small season writes a structured `validity.json` with
`V10 pass: false` and the season CLI returns the gate message.

---

## F5 — P2: delegated-review exclusion is unreachable in production

**Where**
- `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` reads
  `record.delegatedReview ?? record.verification` and excludes with
  `UNVERIFIED_DELEGATED_WORK`.
- `src/farmbench/engine/verification.ts#verificationFieldsFor` computes
  `delegatedReview` (line 898) for `get_verification_status` and scoring only.
- Neither `AttemptManifest` (`season/orchestration.ts`) nor `RunResultRecord`
  (`runner/results.ts`) carries the field; no production caller passes it to
  `isRankable` (only `tests/verification-telemetry.test.ts`).

**Evidence**
`rg "delegatedReview" src` yields only `verification.ts`, `rankability.ts` and
the provider/telemetry tests; no manifest or record producer.

**Fix**
Add an optional `delegatedReview` field to `RunResultRecord` and
`AttemptManifest`, populate it in `season/attempt.ts` from
`verificationFieldsFor(session.run.state).delegatedReview`, and let
`shouldExcludeFromRanking` consume it (the logic already exists). Add an
attempt-level test that an unreviewed delegated outcome is excluded.

---

## F6 — P2: `RANKABLE_OUTCOMES` is a published view with no live consumer

**Where**
- `src/farmbench/runner/rankability.ts:22` exports `RANKABLE_OUTCOMES` as a
  copy of `RANKABLE_OUTCOME_LIST`; `isRankableOutcome` (line 27) reads the
  separate private `RANKABLE_OUTCOME_SET`.
- Only re-export (`src/farmbench/public/ops-runner.ts`) and one unit test
  consume it.

**Evidence**
`rg -n "RANKABLE_OUTCOMES" src` → declaration + `ops-runner.ts` re-export only.
The live allowlist consulted by `shouldExcludeFromRanking` is
`RANKABLE_OUTCOME_SET`.

**Fix**
Have `isRankableOutcome` read `RANKABLE_OUTCOMES` directly (and keep the list
literal as its construction source), or remove the published `RANKABLE_OUTCOMES`
and update `lat.md/scoring.md#Rankability and validity gates` to name
`RANKABLE_OUTCOME_LIST`. One object should be both published and consulted.

---

## F7 — P2: agent-facing orientation omits the rankability rules

**Where**
- `src/farmbench/engine/observe.ts#buildObservation` has no rankability block
  (probe: `observationMentionsRankability: false`).
- `src/farmbench/tools/registry/foundation.ts:1126-1156` `get_season_manifest`
  returns `rankability: { rankable, excluded, minRankedAttempts }` but not the
  allowlist, and its description does not mention the readout.
- `src/farmbench/providers/*` prompt assembly never mentions rankability.

**Evidence**
`probes/probe-rankability-surface.seed1.out` → `orientation`.

**Fix**
Add `rankableOutcomes: ['completed','bankrupt']` to the `rankability` object in
`get_season_manifest`, mention the readout in the tool description, and (if the
benchmark wants pre-play orientation) add a static policy block to
`buildObservation`. No hidden state is needed — these are constant policy
values.

---

## F8 — P3: V10 is self-referential when only a board file is supplied

**Where**
- `src/farmbench/validity/publish-gate.ts:101` reads the count from `--board`;
  lines 118-128 set
  `verifyRankedAttemptCount: () => attemptsRankedCount ?? rankedAttemptCount ?? null`.
- `readRankedAttemptCount` (line 376) requires `runCount === runs.length`, so a
  fabricated board with 5 rows and evidence `rankedAttemptCount: 5` satisfies
  both sides.

**Evidence**
`probes/probe-publish-small-board.seed1.out` shows V10 failing when the board
has 4 rows (recomputed mismatch), but the same verifier returns the board's own
count when `--attempts` is absent.

**Fix**
Require the sealed attempts manifest (`--attempts`) for a positive V10, or
return `null` from `verifyRankedAttemptCount` when only `--board` is present so
the gate fails closed (`verifier missing`). Update the V10 comment/doc claim
that a board is never an authority.

---

## F9 — P3: `NavBreakdownSchema` marks `coopEquity` optional while the reconciler requires it

**Where**
- `src/farmbench/runner/results.ts:107` `coopEquity: Type.Optional(MoneySchema)`.
- `src/farmbench/engine/scoring.ts:1495-1518` `navAssetTotalCents` adds
  `breakdown.coopEquity` with no `?? 0`.
- `validateNavBreakdown` (`results.ts:1706`) calls
  `assertNavBreakdownReconciles`.

**Evidence**
A hand-built record omitting `coopEquity` passes the schema then fails with
`score.opening.total is inconsistent` (NaN reconciliation) — observed while
building the probe fixtures. Existing `scoreFarmRun` cards always include it.

**Fix**
Make `coopEquity` required in `NavBreakdownSchema` (matching the engine
`NavBreakdown` type) or add `?? 0` in `navAssetTotalCents`.

---

## Summary

| ID | Severity | Title |
|---|---|---|
| F1 | P0 | Every real score card fails schema validation |
| F2 | P1 | Season evidence aborts on absent `results/` directory |
| F3 | P1 | Replicates collapse to one sample; `--runs 5` is not publishable |
| F4 | P1 | Season release report never evaluates V10 |
| F5 | P2 | Delegated-review exclusion unreachable in production |
| F6 | P2 | `RANKABLE_OUTCOMES` has no live consumer |
| F7 | P2 | Agent-facing orientation omits rankability rules |
| F8 | P3 | V10 is self-referential for `--board`-only publication |
| F9 | P3 | `coopEquity` optional in schema, required by reconciler |

