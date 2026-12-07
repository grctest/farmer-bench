# Stage 3 — Exclusion check

Are non-rankable outcomes actually excluded from the leaderboard, not merely flagged?

## Trace

- `buildSeasonLeaderboard` filters manifests through `isRankable` unless `includeExcluded` (`src/farmbench/season/reports.ts:134-137`).
- `exportLeaderboard` filters loaded records through `isRankable` (`src/farmbench/runner/results.ts:1345-1347`).
- `buildLeaderboard` itself does **not** filter: it validates records and throws if any is non-rankable, unless `allowExcluded: true` (`results.ts:1099-1107`). With `allowExcluded` the excluded runs are included in medians and summaries (audit view only).
- `createRunResultRecord` force-sets `excludedFromRanking` when the score is not rankable (`results.ts:416`).

## Assessment

Exclusion removes outcomes on the season/export paths. The low-level builder delegates to callers; its `allowExcluded` option can put excluded runs into a numeric board if misused. Recorded as RANK-04.

## Gate

Effective on the primary paths. Evidence class: source-verified.
