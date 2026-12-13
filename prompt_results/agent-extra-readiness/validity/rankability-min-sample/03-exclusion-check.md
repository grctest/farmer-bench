# Stage 3 - Exclusion check

Are non-rankable outcomes actually excluded from the leaderboard, not merely flagged?

## Trace

- `buildSeasonLeaderboard` (`src/farmbench/season/reports.ts:240-267`) filters `manifests.filter((manifest) => isRankable(manifest))` unless `includeExcluded` is true (`:252-257`), and throws when every attempt was excluded (`:256-260`).
- `exportLeaderboard` (`src/farmbench/runner/results.ts:1339-1355`) filters persisted records through `isRankable` before building (`:1346-1348`).
- `buildLeaderboard` (`:1089-1108`) additionally throws if any validated record is not rankable unless `allowExcluded: true`.
- The audit view keeps excluded attempts only through the explicit `includeExcluded: true` (`reports.ts:257,266`; `buildLeaderboard` `allowExcluded`), which is used for `allAttemptsLeaderboard` (`reports.ts:345-347`) - a labelled audit board, not the ranked one.
- Board rows are tagged `official`/`neighbour` and a mixed view is refused (`tagBoardRows`, `joinBoardViews`, `reports.ts:143-201`; `MIXED_BOARD_SOURCES` at `:171-175`).

## What works

- Exclusion removes outcomes from the ranked board; the annotation path (`smallSample`) is separate from exclusion.
- The audit board is explicitly separate and cannot be merged into the official board (`joinBoardViews` throws on mixed sources, `:184-201`).

## What is broken or missing for an agent

1. `joinBoardViews` has no live caller outside tests (stage 8); the separation is implemented but not yet used by a runtime route.
2. `includeExcluded: true` produces a board whose entries' `runCount` counts excluded attempts, and that number is exactly what V10 trusts when a board file is handed to `farmbench publish` (stage 6).
3. The CLI `leaderboard` command writes its fallback board before checking size (stage 6).

## How to fix

- Use `joinBoardViews` in the dashboard/leaderboard route, or delete it.
- Make V10 recompute rankable counts instead of trusting `runCount`.

## Evidence class

Source-verified. Runtime not re-probed.
