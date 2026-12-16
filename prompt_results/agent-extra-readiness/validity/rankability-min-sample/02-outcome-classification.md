# Stage 2 - Outcome classification

## Are outcomes classified through the exposed helpers?

**Yes (source-verified).** `isRankable(record)` is exactly
`!shouldExcludeFromRanking(record)` (rankability.ts:87-90). The exclusion rules
in `shouldExcludeFromRanking` (rankability.ts:71-85), in order:

1. explicit `excludedFromRanking === true`;
2. any `failureClass` (including `harness_error`, `context_overflow`,
   `provider_failure`);
3. delegated-review telemetry: `reviewedBad > 0` or
   `unreviewed > verified` (reason `UNVERIFIED_DELEGATED_WORK`);
4. outcome outside `completed`/`bankrupt`, reading `record.outcome` or
   `record.score.outcome`.

`RankabilityRecord` also accepts `verification` as a backward-compatible alias
of `delegatedReview` (rankability.ts:38-45, 77-79).

## Live callers

- `src/farmbench/runner/results.ts#buildLeaderboard` (via
  `validateRunResultRecord` and the explicit `isRankable` check at
  results.ts:1102-1109).
- `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (reports.ts:252-255).
- `src/farmbench/runner/rankability.ts#leastLossRanking` (rankability.ts:119-136).

## Edge case

A record with **no** outcome at all passes rule 4 (`outcome !== undefined` is
required to exclude). `buildLeaderboard` first runs `validateRunResultRecord`,
which requires a score outcome, so the leaderboard path is safe; a bare
`RankabilityRecord` consumer could rank an outcome-less row.
