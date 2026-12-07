# Stage 4: Dormant pruning and annual work

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified**.

| Item | Detail | Source (file:line) |
|---|---|---|
| tool | `prune_perennial_block`, `M/A/E` | `registry/perennial-blocks.ts:238-271` |
| handler | `pruneBlock` | `perennial-blocks.ts:431-475` |
| dormant window | `inWindow(day,340,60)` | `:443`; profile `:158-159` |
| once/year | `lastPruneYearIndex === yearIndex` | `:446-448` |
| cost | `max(1, round(acres×12_000))`, cash-gated | `:449-455`; profile `:166` |
| ledger/mutation | `applyBlockWork`: patch + `labor`/`cash` | `:524-557` |
| recovery | clears frost injury on success | `:456-474` |
| unpruned penalty | `×0.85` in `perennialBlockFactor` | `:1286` |
| alerts/next tool | `perennial:prune:<field>`; `nextTool` | `:1425-1439,1360-1365` |

Trace: the tool validates block, wrap-around window, once/year stamp and cash before
`applyBlockWork` persists the stamps and posts one balanced entry. The unpruned penalty is consumed
by the same factor that sizes the harvest, so it is consequential.

## Gaps
- **ST-B (Low):** once/year keys on `clock.yearIndex`, not the wrap-around dormant season; a day-360
  and a day-10 prune are two paid passes in one season.
- **ST-C (Low):** `nextTool` returns `harvest_perennial_block` after prune/thin even when the block is
  before its bearing anniversary in the establishment year (`perennial-blocks.ts:1360-1365`).

**Stage 4 verdict: functional, with the two Low gaps.**
