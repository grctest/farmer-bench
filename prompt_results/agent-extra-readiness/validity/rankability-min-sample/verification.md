# Verification

## What was verified

- `isRankable` is shared and live across manifests, reports, gates, attempt records and result cards (`src/farmbench/runner/rankability.ts:88-90`; callers at `season/reports.ts:137`, `season/orchestration.ts:605`, `season/attempt.ts:574`, `validity/gates.ts:753`, `runner/results.ts:1102,1346`).
- `RANKABLE_OUTCOMES` is consulted inside `shouldExcludeFromRanking` (`rankability.ts:83-84`).
- Season/export paths filter excluded attempts before medians (`reports.ts:134-146`, `results.ts:1345-1352`).
- The `<5` hard block is gated on `publication: true`, which the primary callers do not pass (`results.ts:1135-1142`); only the CLI and V10 enforce it (`cli/commands/leaderboard.ts:36-44`, `gates.ts:571-581`).
- `replaceHarnessFailedAttempt` has no in-repo production caller (`grep` → tests + `public/ops-season.ts`).

## What was not verified

- No runtime execution: bash is prohibited and the brief forbids bun test, the check chain, providers and the lat CLI. All verdicts are `source-verified`.
- The fixed-seed dispatcher probe (injecting a harness failure and a short board) was not run.
- Actual season attempt counts at HEAD were not measured.

## Searches performed

- `buildLeaderboard\(|isSmallRankedSample|MIN_RANKED_ATTEMPTS` over `*.ts` → builders, CLI, gates, tests.
- `isRankable\(|shouldExcludeFromRanking\(|RANKABLE_OUTCOMES` over `src` → live consumers listed above.
- `replaceHarnessFailedAttempt` over `*.ts` → manager definition, tests, public barrel.

## Evidence summary

- source-verified: 5 findings (RANK-01..05).
- committed-artifact: 0.
- runtime-probed: 0.
- historical: 0.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days (audit brief). Runtime: **not re-probed**.
