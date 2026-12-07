# Stage 4: Dormant pruning and annual work

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified** unless labelled.

## Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| tool | `prune_perennial_block`, phase `M/A/E`, closed schema | `src/farmbench/tools/registry/perennial-blocks.ts:238-271` |
| schema keys | fallback admits `fieldId`/`field_id` | `tools/input-schema-fallbacks.json` (`all` key); `registry.ts:601-624` |
| handler | `pruneBlock(state, fieldId, clock)` | `perennial-blocks.ts:431-475` |
| dormant window | `inWindow(day, 355, 65)` for cherry | `perennial-blocks.ts:443`; profile `137-138` |
| once/year guard | `lastPruneYearIndex === clock.yearIndex` → reject | `perennial-blocks.ts:446-448` |
| cost | `max(1, round(acres × 26_000))`, cash-gated | `perennial-blocks.ts:449-455`; profile `145` |
| mutation + ledger | `applyBlockWork`: patch block, debit `labor`, credit `cash` | `perennial-blocks.ts:524-557` |
| recovery | successful prune clears persisted frost injury | `perennial-blocks.ts:456-474` |
| unpruned penalty | `factor *= 0.85` when not pruned this year | `perennial-blocks.ts:1286` |
| harvest consumer | `perennialBlockFactor` called by `harvestBlock` | `perennial-blocks.ts:887` |
| observation | `perennial:prune:<fieldId>` alert; `perennialBlockView.nextTool` | `perennial-blocks.ts:1425-1439,1360-1365` |

## Trace
`prune_perennial_block` → `pruneBlock`: validates the field/block, the wrap-around dormant window,
the once-per-year stamp and cash, then `applyBlockWork` persists `lastPruneYearIndex`,
`lastPruneDay`, clears frost injury and posts exactly one balanced `labor`/`cash` entry. The
unpruned penalty is applied by the same `perennialBlockFactor` used to size the harvested lot, so it
is consequential, not a notice. A rejection before `applyBlockWork` returns the unchanged state.

## Gap (CH-B, Low)
The once-per-year guard keys on `clock.yearIndex`, but the dormant window wraps the year boundary
(355–65). Pruning on day 360 of year Y and again on day 10 of year Y+1 are two paid passes in one
physical dormant season, both accepted, both clearing injury. Guard is not season-aligned.

## Gap (CH-D, Low)
`perennialBlockView.nextTool` (`perennial-blocks.ts:1360-1365`) returns
`harvest_perennial_block` once prune and thin are stamped, even for a juvenile (age < 5) cherry
block that will reject harvest with `NOT_BEARING`. The observation can therefore point an agent at
a tool that cannot succeed.

**Stage 4 verdict: functional, with the two Low guard/observation gaps above.**
