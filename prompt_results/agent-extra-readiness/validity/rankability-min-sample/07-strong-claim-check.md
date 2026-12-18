# Stage 7 - Strong-claim check

Can a small sample be presented as a strong result, and does any gate stop it?

## What counts as a "strong claim" in this codebase

- an assigned `rank` on a leaderboard entry (`runner/results.ts#buildLeaderboard`
  1292-1303 assigns ranks to every group, including one-run groups);
- the per-model `medianTerminalNavCents`;
- the `leastLoss` ranking and its best/worst/median summary
  (`runner/rankability.ts#leastLossRanking`/`#leastLossSummary`);
- `medianNavCentsByModel` in the season CLI envelope.

## What the code does

- Rank is assigned unconditionally after grouping; the only caveat is the
  optional `smallSample`/`minimumRankedSamples` fields
  (`results.ts:1274-1276`). `validateLeaderboard` does not require the flag
  when `runCount < MIN_RANKED_ATTEMPTS`.
- `leastLossRanking` filters through `isRankable` only
  (`rankability.ts:119-136`) and `leastLossSummary` returns best/worst/median
  losses even for one row (138-155). `season/reports.ts#buildSeasonReport`
  attaches it unconditionally (346-382).
- `medianNavByModel` has no disclosure (`orchestration.ts:677-695`).
- The web client never renders `smallSample`, so a one-run model's rank is
  shown like any other.
- The publication gate is the one place that refuses: V10 (`gates.ts:625-642`)
  plus the `publication` option in `buildLeaderboard` (1216-1223).

## What works

The `season run` and `publish` paths cannot turn a below-five board into a
published release: the report build throws and V10 fails closed. The
all-attempts audit board is clearly a separate field from the official
`leaderboard`.

## What is broken

- **RB-05 (Medium).** Outside those two paths a small sample is presented with
  a rank and a median, with the caveat as an optional boolean that the UI does
  not render. The `leaderboard` CLI writes `leaderboard.json` for a one-run
  model.
- **RB-10 (Medium).** The least-loss signal - described in
  `lat.md/scoring.md#Rankability and validity gates` as "the evaluation signal
  for cohorts where no attempt profits" - has no minimum-sample disclosure at
  all. A single rankable attempt yields rank 1 with best = worst = median loss.
- **RB-12 (Medium).** `medianNavCentsByModel` is a strong-looking per-model
  number with no `runCount` or `smallSample`.
- **RB-16 (Low).** The report's all-attempts audit board is tagged with the
  same `'official'` board source as the real leaderboard
  (`season/reports.ts:362-368` via `#tagBoardRows`), so a consumer that reads
  `boards.allAttemptsLeaderboard` sees an "official" label on a board that
  includes failed attempts.

## Fix

1. Render `smallSample` as a visible badge and hide/neutralize `rank` for
   entries below the minimum in the web client and CLI.
2. `leastLossSummary` should carry `attempts`, `minimumRankedSamples` and
   `smallSample`, and `buildSeasonReport` should omit `leastLoss` (or mark it
   provisional) below five rankable attempts.
3. Give `medianNavCentsByModel` a `{ value, runCount, smallSample }` shape.
4. Tag the audit board `'audit'` (extend `BoardSource`) instead of `'official'`.
