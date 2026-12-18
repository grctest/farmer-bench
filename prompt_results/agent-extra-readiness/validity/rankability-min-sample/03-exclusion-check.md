# Stage 3 - Exclusion check

Are non-rankable outcomes actually excluded from the leaderboard, or merely
flagged?

## Documented contract

- `lat.md/season-workflows.md#Reports`: `buildSeasonLeaderboard` "filters
  through the shared `isRankable` predicate by default and throws when nothing
  is rankable". `includeExcluded: true` yields the audit board.
- `lat.md/runner-internals.md#Results and provenance`: `buildLeaderboard`
  "rejects an empty input, excluded or failure-classified records, mixed
  seasons, duplicate run ids and records whose provenance identity differs".

## What the code does

- `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (242-269) filters
  `manifests.filter((manifest) => isRankable(manifest))` unless
  `includeExcluded`, throws `RangeError` when nothing is left, then calls
  `buildLeaderboard`.
- `src/farmbench/runner/results.ts#buildLeaderboard` (1160-1179) validates
  every record and throws `TypeError` when any record is not rankable unless
  `allowExcluded === true`.
- `#exportLeaderboard` (1419-1435) filters `isRankable` before building and
  writes the board.
- `season/orchestration.ts#medianNavByModel` (677-695) filters rankable before
  taking medians.
- `season/human-baseline.ts` (line 656) rejects a non-rankable record.
- `runner/results.ts#validateRunResultRecord` (491-497) refuses a record whose
  `failureClass` is set without `excludedFromRanking: true`.
- The dashboard route `_elysia/app/src/routes/runs.ts` only labels
  `ranked: isRankable(record)`; the human board
  `_elysia/app/src/sessions/leaderboard.ts:86` filters.

## What works

Exclusion is a real removal, not a label, on every primary leaderboard build:
season report, export, medians, human baseline. The all-attempts board is a
separate, explicit `includeExcluded` view, and `buildLeaderboard` refuses an
excluded record by default rather than silently dropping it.

## What is broken

- **RB-19 (Low).** Provider identity is not part of any board-level exclusion.
  `#exportLeaderboard` loads every result card in a season
  (`runner/results.ts#loadRunResultRecords` reads all provider directories) and
  filters only by `isRankable`; human sessions are written as
  `provider: 'human'` records under the default season id `human-play`
  (`_elysia/app/src/sessions/manager.ts:77,1253,1365`). The Elysia route
  compensates by filtering `provider !== 'human'`
  (`_elysia/app/src/routes/seasons.ts:131`), but the CLI fallback
  `cli/commands/leaderboard.ts#runLeaderboard` -> `exportLeaderboard` does not.
  Naming an AI season `human-play` (or sharing the id) mixes humans into the AI
  board, contradicting the README's "human results ... stay off the AI
  leaderboard".
- **RB-04 (High, shared with stage 5).** `#exportLeaderboard` calls
  `buildLeaderboard(records)` with no options, so the board uses the default
  `basis: 'terminal'` and no `publication` gate. A season mixing completed and
  bankrupt attempts is ranked with holding marks for one and forced marks for
  the other (`navBasis: 'mixed'`), even though
  `buildSeasonLeaderboard` deliberately defaults to `forced`.

## Fix

1. In `buildSeasonLeaderboard` / `exportLeaderboard`, filter to
   `record.provider !== 'human'` for AI boards (and `=== 'human'` for the human
   board), or give human runs a distinct season id enforced at write time.
2. `exportLeaderboard`: pass `{ basis: 'forced' }` and wire the same
   publication/minimum-sample decision as the season report instead of a bare
   `buildLeaderboard(records)`.
