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

## Enhancement pass

Re-verified every finding against current source; no runtime was run (no bash,
no dispatcher probe, no model provider, no lat CLI).

- RANK-01: `buildLeaderboard` throws below the minimum only with
  `publication: true` (`results.ts:1135-1142`) and otherwise annotates
  (`:1193-1195`); `buildSeasonLeaderboard` (`season/reports.ts:143-146`) and
  `exportLeaderboard` (`results.ts:1351`) do not pass it; writers do not enforce
  it (`results.ts:1408-1508`); the CLI warns and exits 2
  (`cli/commands/leaderboard.ts:36-44,66,74`).
- RANK-02: only tests and the public barrel reference
  `replaceHarnessFailedAttempt` (`season/manager.ts:276-334`;
  `public/ops-season.ts:47`).
- RANK-03: `rankability.ts:83-85` skips the outcome check when undefined.
- RANK-04: `allowExcluded` bypasses the rankable check (`results.ts:1099-1107`).
- RANK-05: V10 trusts the supplied count (`gates.ts:570-581`;
  `publish-gate.ts:163-187`; `evidence.ts:327`).
- NEW-01: V10 is not mandatory (`gates.ts:287-298`) and is conditional
  (`:534-536`), while publish always injects it (`publish-gate.ts:149-161`).

Could not re-verify: actual season attempt counts at HEAD and the fixed-seed
dispatcher probe (runtime not re-probed).

Read/grep queries used:

- Reads: `src/farmbench/runner/rankability.ts`,
  `src/farmbench/runner/results.ts:1040-1517`,
  `src/farmbench/season/reports.ts:115-164`,
  `src/farmbench/season/manager.ts:250-359`,
  `src/farmbench/cli/commands/leaderboard.ts:1-80`,
  `src/farmbench/validity/gates.ts`, `src/farmbench/validity/publish-gate.ts`,
  `lat.md/scoring.md:43-51`.
- Greps: `replaceHarnessFailedAttempt` over `*.ts`;
  `writeLeaderboardStrict|function writeLeaderboard`;
  `smallSample|minimumRankedSamples` in `results.ts`;
  `rankedAttemptCount|normalizeEvidenceInput` in `evidence.ts`.

Evidence classes: every enhancement claim is source-verified; no new
committed-artifact, runtime-probed or historical claims. Counts: confirmed 5,
corrected 0, invalidated 0, new 1.
