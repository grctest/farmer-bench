# Stage 1 - Orientation

## What the docs promise

`lat.md/scoring.md#Rankability and validity gates`: "Only clean completed and
bankrupt outcomes rank; everything else is auditable but excluded."
`isRankable` is the canonical predicate shared by cards, manifests and gates;
`MIN_RANKED_ATTEMPTS` (5) guards small-sample publication; `isSmallRankedSample`
"discloses small samples rather than silently dropping them"; only
`harness_error` needs a same-seed replacement.

## What the agent sees

- The leaderboard entry carries `runCount`, optional `smallSample` and
  `minimumRankedSamples` (`src/farmbench/runner/results.ts:1193-1197`).
- The season CLI warns when a model has fewer than 5 attempts
  (`lat.md/cli-commands.md#Leaderboard and reports`).
- V10 evidence text: `rankedAttempts=<n>; minimum=5; smallRankedSample=<bool>`
  (gates.ts:606-617).

## Rankable outcome set

`RANKABLE_OUTCOMES = new Set(['completed','bankrupt'])`
(rankability.ts:12), consulted in `shouldExcludeFromRanking`
(rankability.ts:83-84).
