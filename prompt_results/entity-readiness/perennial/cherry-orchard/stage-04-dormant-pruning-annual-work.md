# Stage 04 — Dormant pruning and annual work

**Stage verdict:** complete (source-verified; runtime not probed).

## Trace

`prune_perennial_block` (`perennialBlockToolEntries`, order 146.7, domain
`field_work`, phase `M/A/E`, 2 owner hours) →
`pruneBlock(state, fieldId, clock)`.

`pruneBlock` (`src/farmbench/engine/perennial-blocks.ts`):

- `UNKNOWN_FIELD` / `NO_PERENNIAL_BLOCK` / `UNKNOWN_PRODUCT` as appropriate.
- `PRECONDITION_FAILED` when `clock.day` is outside the wrap window
  `dormantStartDay = 355` → `dormantEndDay = 65`
  (`inWindow(355, 65)` handles the wrap).
- Once-per-season guard uses `lastPruneSeasonStartYear`
  (`careSeasonStartYear`): a prune on day 355 and a prune on day 10 of the next
  crop year belong to the same dormant season, so the guard survives the year
  boundary. Legacy rows are normalised by `lastPruneSeasonStartYear(block,
  profile)`.
- `INSUFFICIENT_FUNDS` when cash < `max(1, round(acres × 26_000))`.
- Success calls `applyBlockWork`, which writes `lastPruneYearIndex`,
  `lastPruneDay`, `lastPruneSeasonStartYear` (and clears a persisted
  `frostInjuryPct`), and posts exactly one `labor` debit / `cash` credit of
  `acres × 26_000`.

## Unpruned penalty is real, not a notice

`perennialBlockFactor` computes the dormant season and does
`if (lastPruneSeasonStartYear(block, profile) !== pruneSeason) factor *= 0.85`.
`harvestBlock` calls `perennialBlockFactor` to set `qualityFactor`, which
drives both the harvested pounds and the grade (via 0.85/0.7 thresholds), and so
the lot's `valueCents`. Omitting the prune therefore changes the settled lot
value, not just an alert.

For cherry, a fully cared first bearing year is
`0.25 + 5/(5×1.5) = 0.9167` × noise (0.97–1.0) ≈ **0.889–0.917** (US No. 1).
With the unpruned penalty it is ≈ 0.756–0.779 (US No. 2). Arithmetic is
source-derived, not executed.

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Public tool / schema | `prune_perennial_block` | order 146.7, `field_work`, `M/A/E`; required field alias; 2 owner h | source-verified |
| Window | `pruneBlock` / `inWindow` | 355–65 wrap, inclusive | source-verified |
| Annual guard | `lastPruneSeasonStartYear`, `careSeasonStartYear` | wrap-safe season identity persisted on block | source-verified |
| Cost + ledger | `pruneBlock` → `applyBlockWork` | 26,000¢/ac; one `labor`/`cash` posting | source-verified |
| Yield effect | `perennialBlockFactor` → `harvestBlock` | unpruned ×0.85 flows into quantity and grade | source-verified |
| Frost recovery | `pruneBlock` | clears `frostInjuryPct` on a paid pass | source-verified |
| Recovery after rejection | handler | returns original state + `careWindowData` on failure | source-verified |

## Notes

- Paid care is synchronous (no scheduler work order), so the daily owner-hour
  cap comes from `perennialCapacityGate`; when the `wellbeing` seam is absent the
  cap is disclosed as advisory. That is a seam decision, not a cherry-specific
  bug.
- There is no work-order binding for block pruning, so there is no scheduler
  activation path to stall.
