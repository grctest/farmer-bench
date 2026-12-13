# Stage 2 - Outcome classification

From `--seed 1` runs, are outcomes classified as rankable or not via the exposed helpers?

## Trace

`shouldExcludeFromRanking(record)` (`src/farmbench/runner/rankability.ts:70-85`) excludes when:

1. `record.excludedFromRanking === true` (`:72`);
2. `failureClass` is non-null (`:73-75`);
3. delegated-review telemetry shows reviewed-bad work or more unreviewed than verified (`:76-82`, `verificationRankabilityConsequence`, `:58-68`, reason `UNVERIFIED_DELEGATED_WORK`);
4. `outcome ?? score.outcome` is defined and not in `RANKABLE_OUTCOMES` (`:83-84`).

`isRankable` (`:88-90`) is its negation.

Live callers: `leastLossRanking` (`:119-136`), `buildSeasonLeaderboard` (`src/farmbench/season/reports.ts:254`), `buildSeasonReport` (`:335`), `exportLeaderboard` (`src/farmbench/runner/results.ts:1347`), `buildLeaderboard` (`:1103`), season orchestration (`src/farmbench/season/orchestration.ts:616`), the dashboard (`src/_elysia/app/src/sessions/leaderboard.ts:93`), run routes (`:592`) and the human baseline (`src/farmbench/season/human-baseline.ts:656`).

## What works

- Classification is one shared predicate; there is no second allowlist elsewhere.
- Failure classes, explicit exclusion and delegated-review telemetry all exclude.
- V2 (`src/farmbench/validity/gates.ts:746-786`) checks that each outcome's recorded `excluded` flag matches the policy and requires forced liquidation on bankruptcy and same-seed replacement for harness errors.

## What is broken or missing for an agent

1. **Undefined outcome is rankable.** The guard at `:84` only excludes when an outcome exists; a bare `RankabilityRecord` with no outcome and no failure class is rankable. Validated run results always carry `score.outcome`, but `isRankable` is public and accepts the loose shape.
2. **Delegated-review telemetry is optional and advisory**: if both `delegatedReview` and `verification` are absent, no exclusion occurs; nothing requires the telemetry to be supplied.
3. **No observable classification during play** (stage 1).

## How to fix

- Treat an undefined outcome as excluded (fail closed).
- Require delegated-review telemetry on manifests that contain delegated work, or document that absence means no delegation.

## Evidence class

Source-verified. Runtime not re-probed.
