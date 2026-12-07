# Stage 6 — Small-sample probe

Publish with fewer than five ranked runs; is the result blocked or only annotated `smallSample`?

## Trace

- `buildLeaderboard` throws for a small group only when `options.publication === true` (`src/farmbench/runner/results.ts:1135-1142`).
- Otherwise it annotates the entry with `smallSample: true, minimumRankedSamples: 5` (`results.ts:1193-1195`).
- `buildSeasonLeaderboard` calls `buildLeaderboard` without `publication` (`src/farmbench/season/reports.ts:143-146`).
- `exportLeaderboard` calls `buildLeaderboard(records)` without `publication` (`results.ts:1351`).
- `writeLeaderboard`/`writeLeaderboardStrict` validate and write; neither enforces the minimum (`results.ts:1408-1508`).
- Only `runLeaderboard` in the CLI warns and returns exit code 2 before writing (`src/farmbench/cli/commands/leaderboard.ts:18-44, 66, 74`).

## Assessment

The minimum-sample rule is advisory at the library level and hard only in the CLI wrapper (and V10 in the validity path). A library caller can publish a four-run board. Recorded as RANK-01.

## Gate

Observable (annotation) but not settled (no hard block by default).
Evidence class: source-verified.
