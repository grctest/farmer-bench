# 03 Exclusion check

## Scope

Are non-rankable outcomes actually excluded from the leaderboard, not merely
flagged?

## Contract and live callers

- `src/farmbench/runner/results.ts#buildLeaderboard` (line 1212) validates each
  record and, unless `allowExcluded: true`, throws
  `Cannot rank results that are excluded or carry a failure class` if any
  record fails `isRankable` (line 1226).
- `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (line 243) filters
  attempts through `isRankable` before calling `buildLeaderboard`, so excluded
  attempts never reach a ranked board. `includeExcluded: true` produces the
  audit board only.
- `src/farmbench/runner/results.ts#exportLeaderboard` (line 1476) filters
  `isRankable(record)` and refuses to write a board with no ranked results.
- `src/farmbench/validity/gates.ts#evaluateOutcomes` (line 951) re-derives the
  expected exclusion for V2; a mismatch fails the gate.

## Runtime probe (`--seed 1`)

`probes/probe-leaderboard-min-sample.seed1.out` (section `exclusion`):

| Probe | Observed |
|---|---|
| `buildLeaderboard([completed, failed])` | throws `Cannot rank results that are excluded or carry a failure class` |
| `buildLeaderboard([completed, failed], { allowExcluded: true })` | returns audit board with `runCount: 2` |
| `buildSeasonLeaderboard([completed, bankrupt, harness-failure])` | ranked board `runCount: 2` (the failure is dropped, not flagged) |
| `buildSeasonLeaderboard([only harness-failure])` | throws `Cannot build a ranked leaderboard: every attempt was excluded` |

## What works

- Exclusion is structural on the ranked path: non-rankable attempts are
  removed or the build throws; they are never present-but-flagged on an
  official board.
- The all-attempts audit board exists as a separate, explicitly labelled view
  (`buildSeasonReport.boards.allAttemptsLeaderboard`).

## What is broken or missing

- The exclusion mechanism is correct but cannot be reached on a real scored
  run in this tree: the P0 score-card schema defect (see
  [findings-and-fixes.md](findings-and-fixes.md) F1) turns every real attempt
  into a harness error, so every board is empty. The probe above therefore uses
  valid synthetic records to exercise the contract.
- `isRankable(record, board)`'s optional board-configuration comparison
  (`rankability.ts:158-170`) has no production caller; all live calls pass one
  argument. Configuration mixing is instead caught by
  `resultProvenanceIdentityKey` in `buildLeaderboard`, so the two-argument
  branch is dead API.

## Fixes

1. No change needed to the exclusion filter itself.
2. Either use the board-configuration form of `isRankable` in
   `buildLeaderboard` (or drop the unused parameter/update the docs) so the
   published contract and live calls match.

## Evidence classes

`source-verified`, `runtime-probed`.

