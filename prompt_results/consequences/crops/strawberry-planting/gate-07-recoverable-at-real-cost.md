# Gate 7 — Recoverable at real cost

**Gate:** prune, thin, harvest, sell and remove are reachable, bounded and charged once; no action silently
restores full grade, unhaircut value or establishment value.
**Verdict: PASS.**

| Trace element | Record |
|---|---|
| Public tool/action and schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`; `repair_structure`; paid disposal via `donate`/`sell_direct`/`process_value_added_batch`. |
| Registration/availability predicate | Prune only days 340–60, thin only 90–150, each once per season/year; harvest once per field-year; removal once per block; all `M/A/E` and owner-hour capped. |
| Handler | `perennialBlockToolEntries`; `repairToolEntries` for the structure. |
| Engine mutation | `pruneBlock` clears `frostInjuryPct` to 0 and stamps the season; `thinFruit` rewrites load; `harvestBlock` mints the lot and history; `sellPerennialFruitLot` consumes it; `removeBlock` releases structure; `disposePerennialFruitLot` removes a refused lot. |
| Scheduler/Night caller | None for recovery; Night only wears the structure and stamps new injury. |
| Persisted state | Recovery writes are bounded: prune clears only frost injury (disease/load/history survive), thin changes only load, removal ends the block, disposal ends the lot. |
| Observation/alert | Each recovery is named by an alert enabling tool (`perennial:frost` → prune, `perennial:disease` → remove, `perennial:harvest` → harvest). |
| Recovery action | Prune 12,000¢/acre + 2 h; thin 18,000¢/acre + 2 h; harvest 3 h (no cash); sell 0 h; remove 2 h; repair priced by condition; disposal 2,500¢. |
| Buyer/disposal gate | Sell: grade/lien/instant-sale; remove: structure lien; disposal: paid. |
| Ledger/NAV settlement | Prune/thin debit `labor`; repair debits `repairs`; sale `cash`/`crop_sales`; disposal `losses`; removal `cash`/`equipment`. No posting restores the haircut or the grade. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#removeBlock`; `src/farmbench/tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS`. |
| Evidence class | source-verified. |

## Evidence notes

- **Bounded once-only:** prune is guarded by `lastPruneSeasonStartYear` (a second prune in the same dormant season returns `PRECONDITION_FAILED` with no ledger line and no owner hours, because `chargePerennialHours` runs only on success); thin by `lastThinYearIndex`; harvest by `lastPerennialHarvestYearIndex` plus the history guard; sale by lot consumption; removal by block existence. Replay returns a refusal, not a second posting.
- **No free restoration:** prune clears frost injury (a paid reset of that one penalty) but never restores the biennial history, disease, or the provisional haircut; the haircut is applied at harvest and never removed by any caller. Grade is fixed at harvest.
- **Removal is a real exit, not a refund:** salvage is `structure.resaleValueCents` (condition-scaled after monthly wear), and a same-year establishment-year harvest removes salvage entirely (`sameYearRemovalChargeCents`). It reports `navBasisCents` and `removalHaircutCents`; the ledger does not post the haircut as a loss (F10).
- **Repair:** `repair_structure` can restore the block structure's condition/resale at a price, so the NAV structure has a paid recovery path independent of the biological block.
