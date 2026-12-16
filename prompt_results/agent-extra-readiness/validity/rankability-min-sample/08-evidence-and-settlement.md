# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce observable evidence that ranking rules are enforced?

**Yes for the season path, advisory elsewhere (source-verified).**

- A 365-day season produces attempt manifests; `buildSeasonLeaderboard` filters
  them through `isRankable` and throws when nothing survives
  (reports.ts:252-260). A fully failed season therefore gets no leaderboard
  instead of fabricated ranks.
- `attemptExcludedFromRanking` is stamped on result records from the same
  predicate (`lat.md/scoring.md#Rankability and validity gates`), so the
  exclusion is persisted rather than recomputed differently later.
- V2 (`evaluateOutcomes`, gates.ts:813-853) cross-checks each outcome's
  `excluded` flag against `shouldExcludeFromRanking` and requires
  `forcedLiquidation` for bankrupt rows.
- V10 text is published in the release report.

## Where the annotation remains advisory

- The `smallSample` field on a raw leaderboard entry.
- The leaderboard CLI warning.

## Settlement

Ranking rules post no cash and mutate no farm state. Their consequence is
membership in a published board, and that consequence is enforced by
`buildSeasonLeaderboard` + V10 on the publication path.
