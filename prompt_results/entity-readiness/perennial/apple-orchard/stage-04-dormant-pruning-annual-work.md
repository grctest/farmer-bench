# Stage 4 — Dormant pruning and annual work

**Result: fully functional.** All gates pass. Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass · Reachable pass · Executed pass · Effective pass (unpruned penalty is consumed at harvest, not just noticed) · Observable pass · Settled pass · Repeatable pass (once-per-season guard survives year rollover).

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `prune_perennial_block` (`tools/registry/perennial-blocks.ts:239-295`), order 146.7, `field_work`, `M/A/E`, closed schema requires `fieldId`/`field_id`, admits `dry_run` | source-verified | Single entry |
| Registration / availability | No `available`/`prerequisite`; phase `M/A/E` | source-verified | — |
| Handler | Owner-hour gate then `pruneBlock(state, fieldId, state.clock)`; success/failure attach `careWindowData(state, fieldId, 'prune')` | source-verified | Rejection preserves `state` |
| Engine mutation | `engine/perennial-blocks.ts#pruneBlock` (`:512-563`): window, once-per-season, cash, `applyBlockWork` | source-verified | Clears persisted frost injury on paid recovery |
| Scheduler / Night caller | Synchronous; `PERENNIAL_OWNER_HOURS.prune = 2`; no work order | source-verified | — |
| Persisted state / invariants | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, `frostInjuryPct: 0`; invariant validates crop id/system/load/history | source-verified | Season stamp is wrap-aware |
| Observation / alert | `perennial:prune:<fieldId>` alert with `enablingTool: prune_perennial_block`, severity high when `late > 30`; `perennialBlockView.nextTool`, `lastPruneYearIndex` | source-verified | — |
| Ledger / NAV settlement | `applyBlockWork`: debit `labor`, credit `cash`, `max(1, round(acres × 24,000))` for apple | source-verified | One posting |
| Exact source symbols | `engine/perennial-blocks.ts#pruneBlock`, `#inWindow`, `#careSeasonStartYear`, `#lastPruneSeasonStartYear`, `#applyBlockWork`, `#perennialBlockFactor` | source-verified | — |

## Complete trace

Apple dormancy window is 350–70 (wrap). `inWindow(day, 350, 70)` returns `day >= 350 || day <= 70`. Because a wrap window spans New Year, `careSeasonStartYear(day, 350, 70, yearIndex)` returns `yearIndex` for days ≥350 and `yearIndex − 1` for days ≤70, so a prune on day 355 and one on day 10 are the **same** care season. `pruneBlock` compares `lastPruneSeasonStartYear(block, profile)` with that value and returns `PRECONDITION_FAILED` on a repeat — the guard persists through a year boundary.

Costs: `max(1, round(acres × pruneCostCentsPerAcre))` = 24,000¢/ac for apple, charged through `applyBlockWork` as a single `labor` debit / `cash` credit. Cash check occurs before any mutation. On success it stamps `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` and, if a frost-injury stamp exists, clears `frostInjuryPct` to 0 with `lastFrostInjuryYearIndex` set to the current year — a priced recovery path.

Effectiveness: an unpruned block is **not** merely noticed. `perennialBlockFactor` (line 1477–1483) recomputes the same care-season identity and multiplies the factor by `0.85` when `lastPruneSeasonStartYear(block, profile) !== pruneSeason`. `harvestBlock` calls `perennialBlockFactor` (line 1004), so the haircut reduces fruit quantity, quality grade and lot value at the single settlement consumer. `perennialQualityFactorForField` exposes the same factor to `get_field_status`.

## Failure / recovery

Out-of-window prune → `PRECONDITION_FAILED` with `expectedWindow {350,70}`, `nextOpenDay`; repeated work in one season → `PRECONDITION_FAILED`; insufficient cash → `INSUFFICIENT_FUNDS`; owner-hour cap → `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day`. All preserve state; the agent recovers by waiting for the window/year or restoring cash/capacity.
