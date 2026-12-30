# Stage 4 — Dormant pruning and annual work

## Scope

Verify `pruneBlock` enforces the dormant window 345–60 and the once-per-season
`lastPruneSeasonStartYear` guard, charges `acres × pruneCostCentsPerAcre`
through `applyBlockWork`, and that an unpruned block actually suffers the
`perennialBlockFactor × 0.85` penalty at harvest rather than only a notice.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Dormant window 345–60 enforced | pass | source-verified | `pruneBlock` (511-563) line 522 `inWindow(day, dormantStartDay, dormantEndDay)` → `PRECONDITION_FAILED` |
| Season-spanning once-per-season guard | pass | source-verified | `careSeasonStartYear` (349-362), `lastPruneSeasonStartYear` (365-381), comparison at 527 |
| Charge = `max(1, round(acres × pruneCostCentsPerAcre))` | pass | source-verified | `pruneBlock` lines 533-537 |
| Posting through `applyBlockWork` (labor/cash) | pass | source-verified | `pruneBlock` 540-562 → `applyBlockWork` 611-645 |
| Unpruned block multiplies harvest factor by 0.85 | pass | source-verified | `perennialBlockFactor` 1475-1484 (`lastPruneSeasonStartYear !== pruneSeason → factor *= 0.85`) |
| Penalty reaches settlement (not only a notice) | pass | source-verified | `harvestBlock` 1008 calls `perennialBlockFactor`; `grade` and `quantityLb` both derive from it (1019-1026) |
| Prune recovers persisted frost injury at a price | pass | source-verified | `pruneBlock` 541-552 clears `frostInjuryPct`; factor reads it at 1494-1497 |
| Prune on an unestablished field refused | pass | source-verified | `pruneBlock` 517-518 `NO_PERENNIAL_BLOCK` |
| Insufficient cash refused | pass | source-verified | `pruneBlock` 538-539 `INSUFFICIENT_FUNDS` |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `prune_perennial_block` (`tools/registry/perennial-blocks.ts:244-300`), phase `M/A/E`, `additionalProperties:false`, required `fieldId|field_id`. |
| Registration | `perennialBlockToolEntries` order 146.7; `REQUIRED_TOOL_ARGS` entry `prune_perennial_block: [['fieldId','field_id']]` (`tools/registry.ts:609`). |
| Availability predicate | phase `M/A/E`; no state predicate; owner-hour gate `PERENNIAL_OWNER_HOURS.prune = 2`. |
| Handler | reads `fieldId`, gates owner hours, calls `pruneBlock`, returns care-window disclosure (`careWindowData`) and charges owner hours. |
| Engine mutation | `pruneBlock` → `applyBlockWork`: writes `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` (+ optional frost-injury clear); posts ledger `labor` debit / `cash` credit. |
| Scheduler / Night | None; synchronous. Structure wear is the unrelated Night writer (`finance/structure-wear-night.ts`). |
| Persisted state + invariants | `PerennialBlockState.lastPruneSeasonStartYear` / `lastPruneYearIndex` / `lastPruneDay`; `invariants-extra.ts` type/range checks (`establishedDay` 1..365, cropId/system enums). |
| Observation / alert | `perennialBlockAlerts` emits `perennial:prune:<fieldId>` with `expectedWindow {345,60}`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool: 'prune_perennial_block'`, severity `high` when `late > 30` (lines 1899-1918). |
| Ledger / NAV settlement | One `labor` debit / `cash` credit per pass. `pruneCostCentsPerAcre = 28,000`. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#careSeasonStartYear`, `#lastPruneSeasonStartYear`, `#applyBlockWork`; `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`. |
| Evidence class | source-verified |

## Annual-work arithmetic (source-verified)

- 1 acre grape: `acres × 28,000 = 28,000 ¢` per dormant season.
- Window 345–60 accepts day 350 (year n) and day 10 (year n+1) as the **same**
  season; the second is refused with `PRECONDITION_FAILED`.
- Harvest with `open_center`, age 3, pruned, no stress:
  base `0.25 + 3/(3×1.5) = 0.9167` × noise (0.97–1.0) → 0.889–0.917 (grade
  `US No. 1`). Unpruned: ×0.85 → 0.756–0.779 (grade `US No. 2`, quantity −15%).

## Verdict

**Fully functional** (source-verified).
