# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair and its live-caller
chain (or the documented absence of one). No test suite or season was run;
see `README.md` for the method.

Counts: **Critical 0, High 4, Medium 8, Low 7.**

---

## High

### RB-01 - Harness-failure replacement loop is unwired
- `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (280-338)
  has no production caller: grep finds only `public/ops-season.ts` (re-export)
  and `tests/unit/season/manager.test.ts`.
- `#assertSeasonCloseable` (374-431) is called only from
  `src/farmbench/season/orchestration.ts#closeSeasonArchiveContent` (578),
  which runs only when `OrchestrationOptions.archiveContentReader`
  (orchestration.ts:176) is supplied; no caller sets it and `season/cli.ts`
  never does.
- `lat.md/season-workflows.md#Cost and closure reporting` promises the
  close-time replacement requirement.
- Fix: declare a same-seed replacement for archived harness errors inside
  `orchestrateSeason` (or add `farmbench season replace`), run
  `assertSeasonCloseable(live)` unconditionally before writing the manifest,
  and keep the archive-content seal as an optional extra.

### RB-02 - V2 keys harness replacement on status, not failure class
- `src/farmbench/validity/gates.ts#evaluateOutcomes` (838-878) calls
  `requiresSameSeedReplacement(outcome.status)` and never reads
  `OutcomeHandlingEvidence.failureClass` (declared gates.ts:108).
- `src/farmbench/season/attempt.ts#recordHarnessFailure` (236-294) writes
  `outcome: 'agent_failure'` with `failureClass: 'harness_error'`;
  `#DAY_OUTCOME_TO_FARM_OUTCOME` (162-170) has no `harness_error` value. A
  manifest-derived V2 row therefore never triggers the replacement check.
- Fix: `requiresSameSeedReplacement(outcome.failureClass ?? outcome.status)`;
  compute `shouldExclude` from `{ outcome: status, failureClass }`; add a
  verifier that re-reads the sealed manifest instead of trusting
  `replacementSeedSame`.

### RB-03 - V10 count is not bound to the season
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (63-114)
  reads `--board` once (`#rankedCountFromBoard`, 186-191) and uses it both as
  the submitted count and as the "independent" verifier
  (`verifyRankedAttemptCount: () => rankedAttemptCount ?? null`, line 89).
- `#readRankedAttemptCount` (194-209) accepts arbitrary JSON, silently skips
  entries without a safe-integer `runCount`, and takes the minimum of the
  rest. Nothing checks the board's season or run ids against `--attempts`.
- `lat.md/validity.md#Publication gates` claims the count is "verified rather
  than trusted".
- Fix: derive per-model rankable counts from the sealed `--attempts` manifest
  with `rankability.ts#isRankable`; if `--board` stays, require
  `board.seasonId === manifest.seasonId`, cross-check run ids, and reject
  entries missing `runCount`.

### RB-04 - Official export board can mix valuation bases and skips publication
- `src/farmbench/runner/results.ts#exportLeaderboard` (1419-1435) calls
  `buildLeaderboard(records)` with no options; `buildLeaderboard` defaults to
  `basis: 'terminal'` (1225), which is holding for completed attempts and
  forced for all others, and skips the `publication` check (1216-1223).
- Live caller: `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard`
  (73) when no season manifest exists; it then `writeLeaderboard`s the board.
- `src/farmbench/season/reports.ts#buildSeasonLeaderboard` deliberately
  defaults to `basis: 'forced'` (266) for the same data.
- Fix: `buildLeaderboard(records, { basis: 'forced', publication: true })`
  (or thread caller options), and only write after the minimum-sample
  decision.

---

## Medium

### RB-05 - Minimum sample is an annotation outside two paths, and the UI drops it
- `src/farmbench/runner/results.ts#buildLeaderboard` annotates
  `smallSample` at 1274-1276 and blocks only at 1216-1223 with
  `publication: true`.
- Only `src/farmbench/season/cli.ts#runSeasonCli` (289) passes it; the
  `leaderboard` CLI (`cli/commands/leaderboard.ts:65-75`) writes the board
  after a stderr warning only.
- `_elysia/app/src/redact.ts#leaderboardView` (272) carries the flag into
  `protocol.ts#LeaderboardEntryView` (710), but no module under `src/_astro`
  reads `smallSample`.
- Fix: make the block the default (explicit `allowSmallSample` opt-out),
  refuse `writeLeaderboard` on flagged entries by default, and render the
  badge in the season leaderboard UI.

### RB-06 - Default season run count contradicts the publication gate
- `src/farmbench/season/cli.ts#parseSeasonOptions` defaults `--runs` to 1
  (725, 861); `src/farmbench/season/manager.ts#resolveSeasonRunCount` (26-40)
  only warns. The report path defaults to `publication: true`
  (`season/cli.ts:283-290`), so a default season executes fully and then
  throws in `buildSeasonLeaderboard`/`buildLeaderboard`.
- Fix: default to `PILOT_OFFICIAL_N` (5) or refuse to start when publication
  is required and the planned ranked count is below the minimum.

### RB-07 - Rankability predicate fails open on a missing outcome
- `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` (71-85):
  `outcome !== undefined && !RANKABLE_OUTCOMES.has(outcome)` returns `false`
  when both `record.outcome` and `record.score?.outcome` are absent, so
  `isRankable({})` is `true`. `scoreFarmRun` also defaults an unknown day
  outcome to `completed` (`src/farmbench/engine/scoring.ts:1300`).
- Fix: treat an undefined outcome as excluded (or require an explicit
  `allowUnclassified`), and reject an unmapped `DayOutcome` in
  `scoreFarmRun` instead of defaulting.

### RB-08 - `RANKABLE_OUTCOMES` is a mutable exported Set
- `src/farmbench/runner/rankability.ts:12` exports `new Set([...])`, read by
  `#shouldExcludeFromRanking` (84) and re-exported through
  `src/farmbench/public/ops-runner.ts`. Any consumer can `.add`/`.delete` and
  change the canonical policy process-wide.
- Fix: export a `readonly` array plus a private frozen set (or
  `isRankableOutcome(value)`), never the mutable set.

### RB-09 - Delegated-review exclusion is unreachable
- `rankability.ts#RankabilityRecord.delegatedReview`/`verification`
  (38-45) and `#verificationRankabilityConsequence` (58-68) implement
  `UNVERIFIED_DELEGATED_WORK`.
- No carrier exists: `season/orchestration.ts#AttemptManifest` (70-148) and
  `runner/results.ts#RunResultRecordSchema` (259-315) have no such field.
  `src/farmbench/engine/verification.ts#verificationFieldsFor` (841-898)
  computes `delegatedReview` only for a field-report read model.
- Fix: thread the telemetry into the manifest/result card and its seal, or
  remove the branch so the documented exclusion is not implied.

### RB-10 - Least-loss signal has no minimum-sample disclosure
- `src/farmbench/runner/rankability.ts#leastLossRanking` (119-136) filters
  only through `isRankable`; `#leastLossSummary` (138-155) publishes
  best/worst/median for a single row.
- `src/farmbench/season/reports.ts#buildSeasonReport` attaches it
  unconditionally (346-382), and `lat.md/scoring.md#Rankability and validity
  gates` calls it the evaluation signal when nothing profits.
- Fix: include `attempts`, `minimumRankedSamples` and `smallSample` in the
  summary and omit or mark `leastLoss` below five rankable attempts.

### RB-11 - Agent-facing rankability readout is raw, seed-bearing and cannot address a season
- `src/farmbench/tools/registry/foundation.ts` entry 257-265 with handler
  `invokeE2` 1044-1060; available in every phase (`foundation.ts:1315-1323`).
  Chain: `foundationToolEntries` -> `tools/registry.ts#TOOL_REGISTRY` ->
  `availableToolsForState` -> `runner/dispatcher.ts#invokeTool`.
- It returns the raw `SeasonManifestBundle` including `seed`/`baseSeed`
  (`season/orchestration.ts#AttemptManifest`), while
  `runner/results.ts#assertPublicArtifactDisclosesNoSeed` guards other public
  artifacts.
- `TOOL_ARG_KEYS_BY_NAME` has no `get_season_manifest` entry and `seasonId`
  is absent from `COMMON_TOOL_ARG_KEYS`, so
  `input-schema-fallbacks.ts#fallbackArgKeysFor` never offers `seasonId`;
  `tools/registry.ts#readToolArgKeys` reduces the provider schema to
  `action`.
- Fix: add `get_season_manifest: ['seasonId']`, redact seeds, and publish a
  rankability summary (`rankable`, `excluded`, `minRankedAttempts`).

### RB-12 - Per-model median is published without a small-sample marker
- `src/farmbench/season/orchestration.ts#medianNavByModel` (677-695) filters
  rankable runs but not sample size; the result is
  `OrchestrationResult.medianNavCentsByModel` (197) and is printed by
  `src/farmbench/season/cli.ts` (346).
- Fix: publish `{ value, runCount, smallSample }` using
  `rankability.ts#isSmallRankedSample`.

---

## Low

### RB-13 - Replacement-chain helper receives season equality as `sameSeed`
- `src/farmbench/validity/retention.ts#assertReplacementChain` (99-110)
  passes `sameSeed: failed.seasonId === replacement.seasonId` into
  `#assertReplacementOnlyForHarnessError` (74-97), whose error says
  "harness replacement must reuse the original seed".
- `src/farmbench/season/reports.ts#assertReplacementEvidence` (712-714)
  compensates with a real seed comparison, but the exported helper alone
  cannot prove it.
- Fix: add `seed` to `RetainedEvidenceRecord` and compare seeds inside the
  helper.

### RB-14 - Minimum-sample constants are duplicated without a cross-check
- `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS` (9) and
  `src/farmbench/season/pilot.ts#PILOT_OFFICIAL_N` (14) both encode 5;
  `season/manager.ts#resolveSeasonRunCount` uses the pilot constant while V10
  and the board use the rankability constant.
- Fix: have `pilot.ts` import `MIN_RANKED_ATTEMPTS` (or assert equality at
  module load).

### RB-15 - Release workflow can never satisfy V10
- `scripts/release.ts#RELEASE_COMMANDS` (158-170) runs
  `farmbench publish --evidence <artifact> --collect-harness` with no
  `--board`; `src/farmbench/validity/publish-gate.ts:89` then supplies a
  verifier returning `null`, so V10 always fails under the CLI's strict
  default profile (`src/farmbench/cli.ts:275-286`).
- Fix: generate the season board in the release step and pass
  `--board seasons/~<id>/leaderboard.json` (or derive the count from the
  sealed attempts manifest).

### RB-16 - Audit board is tagged `official`
- `src/farmbench/season/reports.ts#buildSeasonReport` (362-368) tags both
  `rankedLeaderboard` and `allAttemptsLeaderboard` with `'official'` via
  `#tagBoardRows`.
- Fix: extend the board source union with `'audit'` and tag the all-attempts
  board accordingly.

### RB-17 - Unknown day outcome defaults to `completed`
- `src/farmbench/season/attempt.ts#DAY_OUTCOME_TO_FARM_OUTCOME` (162-170) is
  exhaustive at compile time, but a runtime value outside the union yields
  `undefined`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` (1300) does
  `outcome ?? 'completed'`, which is rankable.
- Fix: throw or map to `agent_failure` when the lookup is undefined before
  scoring.

### RB-18 - Minimum sample counts rows, not distinct seeds
- `src/farmbench/runner/results.ts#buildLeaderboard` checks `group.length`
  (1218) and V10 counts `runCount` from the board (`publish-gate.ts:194-209`).
  A same-seed harness replacement is a new row with the same seed
  (`manager.ts#replaceHarnessFailedAttempt` copies `seed`), so five rows can be
  four environments.
- Fix: count unique `baseSeed`/effective seeds per group (keeping the
  replacement as a retry of its seed, not a new sample).

### RB-19 - Human result cards can join an AI export board
- `src/farmbench/runner/results.ts#loadRunResultRecords` reads every provider
  directory and `#exportLeaderboard` filters only rankability; human sessions
  are `provider: 'human'` under season `human-play`
  (`_elysia/app/src/sessions/manager.ts:77,1253,1365`).
- `_elysia/app/src/routes/seasons.ts:131` filters humans, but the CLI fallback
  `cli/commands/leaderboard.ts:73` does not.
- Fix: enforce the provider split inside `buildSeasonLeaderboard`/
  `exportLeaderboard` (or make the human season id non-colliding).
