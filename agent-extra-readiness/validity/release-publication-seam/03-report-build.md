# Stage 3 — Report build

The ranked leaderboard is built from attempt manifests filtered by the shared `isRankable` predicate. It consumes scored attempts, but "rankable" is an outcome/status predicate, not a validity or archive-settlement predicate.

## Live chain

`src/farmbench/cli/commands/leaderboard.ts#runLeaderboard:19` → `readSeasonManifest(..., {allowUnsealed:false}):30-35` → `buildSeasonLeaderboard(manifest.attempts):36` → `writeLeaderboard(...):37`. A fallback `exportLeaderboard(settings.dataDir, seasonId)` at `:43` runs when no manifest exists.

`src/farmbench/season/reports.ts#buildSeasonLeaderboard:109` filters with `isRankable(manifest)` at `:117-120` and throws when nothing is rankable (`:121-125`). `isRankable` is `src/farmbench/runner/rankability.ts#isRankable:30`, which is `!shouldExcludeFromRanking` (`:20-27`): exclusion is driven by `excludedFromRanking`, `failureClass`, and membership in `RANKABLE_OUTCOMES` (`completed`, `bankrupt`). There is no archive checksum, seed-commitment, golden-coverage, or validity check in this path.

`buildSeasonReport` (`reports.ts:133-208`) calls `buildSeasonLeaderboard` for the ranked board at `:168-170` and the all-attempts audit board at `:171-173`, then assembles costs, failures, `NO_ACTION_POLICY`, NAV audits and totals. It never calls `collectSeasonEvidence` or any gate.

## Probe result

Probe `P6` ran the real 365-day seed-1 scripted driver (`runScriptedFarmYear('1')` → 1460 ticks, outcome `completed`, score computed from real NAV) and wrapped its score in an attempt manifest. `buildSeasonLeaderboard([manifest])` succeeded with `basis: "forced"`. Probe `P5` also confirmed that an all-excluded input makes `buildSeasonLeaderboard` throw `RangeError: Cannot build a ranked leaderboard: every attempt was excluded` — the rejection is about rankability, not validity.

## Works

- The ranked board drops failed/excluded attempts and keeps an all-attempts audit board (`reports.ts:168-173`).
- The CLI prefers a sealed manifest (`allowUnsealed:false`), so a legacy unsealed manifest cannot silently become a published leaderboard (`leaderboard.ts:30-35`).

## Broken / missing

- An attempt with `completed`/`bankrupt` outcome and no failure class ranks even if its archive is corrupt, its seed commitment was never verified, or V1–V9 are failing. The gate is not a precondition of "rankable" (`rankability.ts:20-31`).
- The leaderboard CLI writes the board to disk (`leaderboard.ts:37`) with no gate call — the same structural gap as the report writer.

## Fix

Have `buildSeasonLeaderboard` accept an optional `ValidityReleaseReport` and refuse to produce a publishable board when `publishable === false`, or introduce a separate `publishSeasonLeaderboard` that calls it. Thread the report through `runLeaderboard` and the season CLI so the written artifact records `publishable`, gate results, and the evidence hash.
