# Findings and fixes — severity ranked

Every finding cites a live-caller chain (`file:line`) or a fixed-seed probe result from this audit. Probe IDs are defined in [README.md](README.md).

## F1 — Critical — `MIN_RANKED_ATTEMPTS` is advisory; small samples publish as strong results

**Evidence**
- P-D: `n=1..4 → smallSample=true, minimumRankedSamples=5, rank=1` and a full leaderboard entry is built for each; `n=5` drops the annotation.
- P-H: `exportLeaderboard succeeded with 1 ranked run: runCount=1 smallSample=true minimumRankedSamples=5 rank=1`; `farmbench leaderboard S-small` printed `"rank": 1, "runCount": 1` and exited 0.
- P-E: `rankedOutcomes=1 publishable=true passingGates=9/9`, gates V1..V9 all true.
- Live callers of `isSmallRankedSample`: `src/farmbench/runner/rankability.ts:42` definition; `src/farmbench/runner/results.ts:1039` (annotation) and `:44` (import); `public/ops-runner.ts:138` (re-export). No validator, gate, or command consumes it. `MIN_RANKED_ATTEMPTS` appears in `rankability.ts:6`, `results.ts:45,1040`, `public/ops-runner.ts:139` only. `validity/gates.ts#ValidityGateId:15-24` has no sample-size gate.

**Root cause:** the constant is documented as a "guarding" threshold but implemented as a disclosure flag; the publication decision (`validityReleaseReport`, `exportLeaderboard`, CLI) never reads it.

**Exact fix**
1. `src/farmbench/runner/results.ts#buildLeaderboard`: when `isSmallRankedSample(runs.length)` and options do not include `allowSmallSample: true`, throw `SMALL_RANKED_SAMPLE` (or omit the entry from the ranked board while keeping it in the audit view). Keep `smallSample` metadata.
2. `src/farmbench/validity/gates.ts`: add `V10: 'Minimum ranked sample'` to `ValidityGateId` and `GATE_NAMES`; add a `minimumRankedSample` field to `ValidityEvidence`; evaluate it with `isSmallRankedSample(rankedAttemptCount)` and `MIN_RANKED_ATTEMPTS` from `runner/rankability.ts`; include it in `evaluateValidityGates` so `validityReleaseReport` fails closed.
3. `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard` and `src/farmbench/season/cli.ts`: refuse to `writeLeaderboard` and return non-zero when the sample is small, unless an explicit `--allow-small-sample` operator flag is supplied.

## F2 — High — `replaceHarnessFailedAttempt` has no live production caller

**Evidence**
- Live-caller search over all of `src/farmbench`: only `src/farmbench/season/manager.ts:236` (definition) and `src/farmbench/public/ops-season.ts:47` (re-export). Real calls exist only in `tests/unit/season/manager.test.ts:102,104,138`.
- P-F: the helper is correct in isolation, but the probe had to call `startSeasonAttempt`/`completeSeasonAttempt` itself; the season orchestration never invokes it. A harness failure stays excluded with no way to swap it into ranking through the live system.
- `requiresSameSeedReplacement` is used only in `validity/gates.ts:317` (evidence check); `manager.ts:246` hardcodes `attempt.failureClass !== 'harness_error'`.

**Root cause:** the replacement policy is implemented as a tested, published library helper that was never wired into the orchestrator or CLI.

**Exact fix**
1. In `src/farmbench/season/orchestration.ts`, add a harness-recovery branch that calls `replaceHarnessFailedAttempt` (imported from `manager.ts`) when `requiresSameSeedReplacement(failureClass)` is true, then executes and scores the replacement through `executeAttempt` so it acquires a real outcome before ranking.
2. Replace the literal in `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt:246` with `!requiresSameSeedReplacement(attempt.failureClass)`.
3. Expose a `farmbench season replace-failed-attempt <season-id> <failed-run-id>` command in `src/farmbench/season/cli.ts` that reuses the helper, for operator-driven recovery.

## F3 — High — missing outcome defaults to rankable; declared replacements classify as rankable

**Evidence**
- P-A: `classify MISSING: exclude=false rankable=true` from `shouldExcludeFromRanking({})` / `isRankable({})`.
- P-F: `replacement status=declared ... rankableBeforeRun=true` — `replaceHarnessFailedAttempt` creates the replacement with no `outcome`, so `isRankable` returns true before it has run.
- Source: `src/farmbench/runner/rankability.ts:20-27`, final line `return outcome !== undefined && !RANKABLE_OUTCOMES.has(outcome)`.
- `validateRunResultRecord` (`results.ts:428` / P-C crash) requires `score.outcome`, so this is latent for persisted cards but live for in-memory attempt arrays (which `buildSeasonLeaderboard` accepts).

**Root cause:** the predicate treats "unknown outcome" as "not excluded" rather than "not rankable".

**Exact fix**
1. `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking`: resolve `const outcome = record.outcome ?? record.score?.outcome; if (typeof outcome !== 'string' || outcome.length === 0) return true; return !RANKABLE_OUTCOMES.has(outcome);`.
2. Extend `RankabilityRecord` with an optional `status` (e.g. `declared`/`started`/`completed`/`failed`) and return `true` from `isRankable` unless the status is terminal. Pass manifest `status` from `season/manager.ts#SeasonModelAttempt` at the `attempt.ts:540` call site.
3. Add a unit test asserting a declared replacement is non-rankable and a missing-outcome record is excluded.

## F4 — Medium — `RANKABLE_OUTCOMES` is not consulted as the single allowlist

**Evidence**
- Live caller search: `RANKABLE_OUTCOMES` appears only at `rankability.ts:9` (definition) and `:26` (inside `shouldExcludeFromRanking`). The docs claim it "lists the eligible outcomes" used across cards, manifests, and gates.
- `src/farmbench/validity/gates.ts:306-308` hardcodes `outcome.status !== 'completed' && outcome.status !== 'bankrupt'`; `src/farmbench/season/reports.ts#buildSeasonReport` hardcodes the same pair in its `completed` tally; neither imports the allowlist.

**Root cause:** duplicated literals beside the canonical set can drift silently.

**Exact fix:** export `isRankableOutcome(outcome: string | undefined): boolean` from `runner/rankability.ts` (backed by `RANKABLE_OUTCOMES`), and replace the hardcoded comparisons in `validity/gates.ts#evaluateOutcomes` and `season/reports.ts#buildSeasonReport` with calls to it. Add a `// @lat: [[scoring#Rankability and validity gates]]` backlink on the export.

## F5 — Medium — rankability and minimum-sample state are invisible to the in-season agent

**Evidence**
- P-G: `get_observation` keys contain no rank/sample/leaderboard field; regex scan → `null`; `buildObservation` (2208 lines) has zero rankability references.
- P-G: 401 registered tools, none rankability-related (`sample_lot`, `get_variety_ranking` are unrelated); `input-schema-fallbacks.ts` and `registry.ts` have no matching names/keys.
- `rankability.ts` helpers are published only via `src/farmbench/public/ops-runner.ts:137-142` (operator API), not as agent tools.

**Root cause:** benchmark-publication state was never added to the observation projection or tool registry.

**Exact fix:** add a read-only `get_rankability_status` tool in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (or a `rankability` view in `engine/observe.ts#buildObservation`) publishing `RANKABLE_OUTCOMES`, `MIN_RANKED_ATTEMPTS`, current ranked count, `isSmallRankedSample(count)`, and basis. Add a fallback schema entry in `src/farmbench/tools/input-schema-fallbacks.ts` and cite `[[tools#Observations]]`.

## F6 — Low — `buildLeaderboard` throws on excluded records instead of filtering them

**Evidence**
- P-C: `buildLeaderboard(mixed) THREW: Cannot rank results that are excluded or carry a failure class`, while `buildSeasonLeaderboard([ok,failed])` returned only `["R-ok"]`.
- Source: `src/farmbench/runner/results.ts#buildLeaderboard:943-956`; filtering lives in callers `:1192` and `season/reports.ts:120`.

**Root cause:** fail-closed design is correct but the filtering obligation is implicit in callers.

**Exact fix:** add `options.filterExcluded?: boolean` to `buildLeaderboard` and perform the `isRankable` filter there when set; have `exportLeaderboard` and `buildSeasonLeaderboard` pass it. Document the contract on the exported symbol via a `// @lat:` backlink to `lat.md/scoring.md#Rankability and validity gates`.

## Probe reproduction notes

All probes were run with `bun` against a byte-identical source copy (hash table in [README.md](README.md)) because the `/workspace` mount intermittently returned EIO. Public-surface entry points used: `createRun`, `createSession`, `invokeTool`, `runScriptedFarmYear`, `buildSeasonLeaderboard`, `buildLeaderboard`, `exportLeaderboard`, `validityReleaseReport`, `planSeasonAttempts`/`failSeasonAttempt`/`replaceHarnessFailedAttempt`/`assertSeasonCloseable`, and the `farmbench leaderboard` CLI. No results in this folder are synthesized.
