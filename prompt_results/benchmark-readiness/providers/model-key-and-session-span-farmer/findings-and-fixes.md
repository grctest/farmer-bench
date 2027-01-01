# Findings and fixes — model key and session span

## Medium

### M1 — V10 independent count merges two providers serving the same model name

- **Evidence (file/symbol + live caller chain):** `src/farmbench/validity/publish-gate.ts#rankedCountFromAttempts` (lines 333–352) does `perModel.set(modelKey, (perModel.get(modelKey) ?? 0) + 1)` using only `attempt['modelKey']`. The caller chain is `evaluatePublicationGate` (line 86) → `rankedCountFromAttempts` (line 122) → `verifyRankedAttemptCount`. With two providers and the same model name, the V10 count merges them and over-states the minimum ranked attempts per provider-model.
- **Fix:** key by `JSON.stringify([provider, modelKey])` (validate `provider` is a string, skip invalid rows) and add a test with two providers sharing a model name.

### M2 — `AttemptRunConfigIdentity` does not include `sessionSpanDays`

- **Evidence (file/symbol + probe):** `src/farmbench/season/orchestration.ts#AttemptRunConfigIdentity` / `#RUN_CONFIG_IDENTITY_FIELDS` contain 7 fields (`horizonDays`, `difficulty`, `observability`, `perturbation`, `rulesHash`, `catalogHash`, `scoringHash`); probe `/tmp/model-key-probe.ts` prints the same list. `orchestrateSeason` checks span separately from `manifest.modelSettings.sessionSpanDays` and skips the check when `modelSettings === undefined` (harness-failure manifests). A consumer reading only `runConfigIdentity` cannot detect a span change, and harness-only seasons can resume with a changed span.
- **Fix:** add `sessionSpanDays` to `AttemptRunConfigIdentity`, populate it from `options.sessionSpanDays ?? 1` in `attemptRunConfigIdentity`, append it to `RUN_CONFIG_IDENTITY_FIELDS`, drop the separate skip-on-missing span check, and update `lat.md/season-workflows.md` plus tests.

## Low

### L1 — `medianNavByModel` is not exported

- **Evidence:** `src/farmbench/season/orchestration.ts#medianNavByModel` is a module-private function (no `export`); only `medianNavCentsByModel` on the orchestration result and `buildModelCostReports` expose it.
- **Fix:** optional export or keep as-is; a direct unit test would be easier if exported.

## Info (verified working)

- `medianNavByModel` groups by `JSON.stringify([provider, modelKey])`, filters `isRankable`, and reads forced-liquidation NAV (`score.terminalBases?.forced.total ?? score.terminal.total`).
- `buildModelCostReports` uses the same key, rejects negative/NaN rates, and leaves cost null without a rate; probe with two providers sharing `shared-model` gave separate medians (opencode 9250, openrouter 1200) and counts (2 each).
- `runDirectoryPath`/`runResultFilePath` safe-encode `provider`/`modelKey`/`runId` (`~..%2F..%2Fescape`) and assert containment.
- `SESSION_SPAN_DAYS = [1,7,30,90,365]` is shared by the protocol schema, the Astro form and the job command builder.
- `spanBucketFor`/`conversationModeFor` math verified (`per-day`, `span:7`, `span:30`).
- `orchestrateSeason` refuses resume on changed horizon/difficulty/observability/perturbation/session span (`tests/unit/season/season-resume.test.ts` 2/2 pass).
- Leaderboards (`buildLeaderboard`, `buildSeasonLeaderboard`) group by `[provider, modelKey]`.

## Implementation status

- **M1 (Medium) — Implemented and verified.** `src/farmbench/validity/publish-gate.ts#rankedCountFromAttempts` now keys the V10 independent count by `JSON.stringify([provider, modelKey])`, skipping records whose `provider` or `modelKey` is not a string. New regression test `tests/unit/validity/release-verifiers.test.ts` → `V10 recomputes the ranked count per provider-model pair` (two providers × 3 attempts sharing `shared-model`; submitted 6, independent minimum recomputes to 3, V10 fails with `recomputed=mismatch`). Existing V10 attempt fixtures in the same file were given a `provider` field to match the real manifest contract.
- **M2 (Medium) — Implemented and verified.** `src/farmbench/season/orchestration.ts#AttemptRunConfigIdentity` now carries `sessionSpanDays`, `RUN_CONFIG_IDENTITY_FIELDS` includes it, and `src/farmbench/season/attempt.ts#attemptRunConfigIdentity` populates it from normalized `options.sessionSpanDays ?? 1`. The separate span check that skipped manifests without `modelSettings` was removed; the identity loop now covers every resumed manifest including harness-failure ones. Tests: `tests/unit/season/season-resume.test.ts` (`reuses completed attempts from the progress journal` rejects a changed span with `/sessionSpanDays/`, and new `a harness-failure manifest without model settings still pins session span`). Docs updated in `lat.md/season-workflows.md#Progress and resume`. Intentional behavior change: harness-failure manifests without `modelSettings` can no longer resume across a session-span change.
- **L1 (Low) — Implemented and verified.** `src/farmbench/season/orchestration.ts#medianNavByModel` is now exported and directly covered by `tests/unit/season/orchestration-report.test.ts` → `two providers serving the same model name never merge medians or costs`, which also exercises `buildModelCostReports` separation, null cost without a rate, and negative-rate rejection.
- **Info items — Already fixed and verified in the current tree.** Provider/model keying in medians, cost reports, leaderboards and directory encoding; `SESSION_SPAN_DAYS`; conversation boundary math; and resume refusal for every identity field all remain as described in the audit and are exercised by the tests above.
