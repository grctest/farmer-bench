# V10 small-sample floor

## What the design promises

- `lat.md/validity.md#Publication gates`: V10 is emitted only when ranking evidence is supplied; `evaluateRankedSample` consults `MIN_RANKED_ATTEMPTS`, so a small ranked sample cannot publish a rank.
- `lat.md/scoring.md#Rankability and validity gates`: `MIN_RANKED_ATTEMPTS` is 5 and `isSmallRankedSample` discloses small samples rather than dropping them.

## What the code does (source-verified)

- `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS = 5`; `isSmallRankedSample(n) = n < 5`; `isRankable` excludes attempts with an explicit exclusion flag, any failure class, an unverified-delegated-work consequence, or an outcome outside `completed`/`bankrupt`.
- `src/farmbench/validity/gates.ts#evaluateRankedSample` requires a safe integer in `[0, ...]` and `!isSmallRankedSample`, else `pass: false` with `rankedAttempts=...; minimum=5; smallRankedSample=true`.
- `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` parses the `--board` file and returns `Math.min(...runCount)` over entries; a board with no numeric `runCount` returns 0 (fail closed).
- `src/farmbench/runner/results.ts#buildLeaderboard` with `{ publication: true }` throws when any model group is a small sample, and `src/farmbench/cli/commands/leaderboard.ts` warns below the floor.

## Verdict

PASS for the floor and for "smallest run": mixing a large run with a tiny one yields the tiny count. See 03 for the self-asserted-count gap when no board is passed.
