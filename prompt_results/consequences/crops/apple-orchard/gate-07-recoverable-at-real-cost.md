# Gate 7 — Recoverable at real cost (apple)

**Verdict: Pass with caveats.** Every documented recovery is reachable, bounded and charged exactly once: paid prune clears frost injury, paid thin resets crop load, harvest mints the lot, sale realises it, removal releases the structure at its worn resale basis. No action restores full grade, full yield or establishment value for free. Disease has no recovery short of removal/replant, and the frost/prune season clock can make an on-time prune fail to recover.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block` [source-verified]. |
| Registration / availability predicate | `TOOL_REGISTRY`, phases `M/A/E`; owner-hour gate applies to establish/prune/thin/harvest/remove, not sell [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts` lines 239–551 [source-verified]. |
| Engine mutation | `#pruneBlock` (clears `frostInjuryPct`), `#thinFruit` (writes load), `#harvestBlock` (lot), `#sellPerennialFruitLot` (cash), `#removeBlock` (structure + salvage) [source-verified]. |
| Scheduler / Night caller | Synchronous tools; none creates a work order [source-verified]. |
| Persisted state | Prune/thin stamps; history; lot; structure removal; `lastPerennialRemovalYearIndex` [source-verified]. |
| Observation / alert | Frost/disease/overdue alerts clear or persist accordingly (`perennialBlockAlerts`) [source-verified]. |
| Recovery action | Prune, thin, harvest, sell, remove. |
| Buyer / disposal gate | Sale guard and disposal (see gate 8). |
| Ledger / NAV settlement | Prune/thin debit `labor`; removal debits `cash` and credits `equipment` for salvage; sale debits `cash` and credits `crop_sales` [source-verified]. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (512–563), `#thinFruit` (566–609), `#harvestBlock` (962–1118), `#sellPerennialFruitLot` (1125–1248), `#removeBlock` (1325–1463) [source-verified]. |
| Evidence class | source-verified. |

## Cost and boundedness of each recovery

| Recovery | Reachable cost | Effect | Bound / once-only guard | Residual |
|---|---|---|---|---|
| Prune | `round(acres × 24,000)` = 960,000¢ on 40 ac + 2 owner hours | Clears `frostInjuryPct`; removes ×`(1 − injury/100)` drag; satisfies the seasonal prune term | One per dormant season (`lastPruneSeasonStartYear`, line 533) | Does not clear disease, restore history, or repair structure |
| Thin | `round(acres × 32,000)` = 1,280,000¢ on 40 ac + 2 owner hours | Sets `cropLoadPct`; removes overload penalty below 65 | One per crop year (`lastThinYearIndex`, line 585) | At/below target there is no factor gain; no disease or frost effect |
| Harvest | 3 owner hours, no cash | Mints the lot, records the year | One per field-year (`lastPerennialHarvestYearIndex`, yieldHistory, `DUPLICATE_LOT`) | A skipped year is not recoverable; only a later year can be harvested |
| Sell | No cash cost | Cash at book value | Lot is consumed; second call `NO_SUCH_LOT` | Refused grade must be disposed (2,500¢), not sold |
| Remove | 2 owner hours | Releases `PERENNIAL-<fieldId>` at `structure.resaleValueCents`; writes field history | Block and structure are removed; same-year re-establish blocked by `lastPerennialRemovalYearIndex` | Wear haircut and (for establishment-year harvest) the same-year charge remain |

## Proof no recovery is free or complete

- Establishment capital is not refunded: removal pays `carriedSalvageCents = structure.resaleValueCents`
  (line 1372), which after wear is below the establishment cost, and reports
  `removalHaircutCents = navBasis − salvage` (line 1457) [source-verified].
- Prune clears only the frost stamp; the disease stamp survives (the prune patch only touches
  `frostInjuryPct`/`lastFrostInjuryYearIndex`, lines 556–560) and the factor still multiplies
  `perennialBlockHealthFactor` (1496) [source-verified].
- Thin cannot raise the factor above the no-overload value: at load ≤ 65 the overload branch
  (1485–1487) does not apply, so the best case is removing a self-inflicted penalty
  [source-verified].
- Harvest cannot be repeated for the year, and a second block on the same field cannot be
  harvested in the same year (`establishBlock` lines 418–423) [source-verified].

## Caveats

1. **Prune can fail to recover within the season.** `blockWinterInjuryPctForCold` suppresses a new stamp only when `lastFrostInjuryYearIndex === clock.yearIndex` (line 744). A prune on day 355 of year Y stamps Y; a cold night on day 5 of Y+1 (same dormant season) can stamp Y+1 again, and the once-per-season prune guard then rejects another prune until day 350 of Y+1. The drag persists through the whole Y+1 bearing season (see finding F3).
2. **Disease has no paid recovery.** Only removal at resale plus a priced replant; `perennial:disease:` names `remove_perennial_block` (1758) [source-verified].
3. `sell_perennial_fruit` on a liened lot returns only `SALE_REQUIRES_LIEN_RELEASE` without the `pay_off_lien`/`release_lien` enabling tool that `removeBlock` includes (lines 1359–1367 vs 1182–1185) [source-verified].
4. Structure wear on the block is not repairable: `repair_structure` requires a completed construct work order bound to a loader (`structure.constructReady`, `lastConstructWorkOrderId`, `src/farmbench/tools/registry/machinery-repair.ts` lines 522–561), and `establishBlock` creates the structure with none of that metadata (`perennial-blocks.ts` 480–487). The only exit that reprices the structure is removal at its worn resale [source-verified].
