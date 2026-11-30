# Gate 5 — Persistent (strawberry)

Care stamps, yield history, block age, structure condition/resale, provisional tags and unharvested status survive ticks, phases and the crop-year boundary.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No tool clears stamps, history, age or tags except the documented once-per-year overwrite | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | Once-per-year guards compare `lastPruneYearIndex / lastThinYearIndex !== clock.yearIndex`; rollover never resets them | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` |
| Handler | `applyBlockWork` patches only the worked stamp; `recordBlockYield` appends and slices to the last 4 | `src/farmbench/engine/perennial-blocks.ts#applyBlockWork`, `#recordBlockYield` |
| Engine mutation | Age derives from `establishedYearIndex` vs `clock.yearIndex`; unharvested years simply add no record | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#harvestBlock` |
| Scheduler/Night caller | Alerts recompute lateness from persisted stamps each tick; next-open rolls to `yearIndex + 1` once late | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Persisted state | `yieldHistory` (advisory and real kept distinct, same-kind same-year collision ignored); structure `condition`/`resaleValueCents` only move via wear/removal | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `#removeBlock` |
| Observation/alert | `perennialBlockView` derives age/years-to-bearing from the clock each read — no cached value to go stale | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` |
| Recovery action | Late care is refused (`PRECONDITION_FAILED`) rather than silently backdated; the stamp stays missing | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` |
| Buyer/disposal gate | Provisional tags persist on the lot from `harvestBlock` to `sellPerennialFruitLot`, including across rollover | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#sellPerennialFruitLot` |
| Ledger/NAV settlement | Ledger lines are append-only; `accountBalanceCents` re-derives cash, so replay replays rather than resets | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

At day 365/730 there is no reset of stamps, history, age, condition, provisional tags or
unharvested status. Advisory records never consume the real harvest slot, keeping the
biennial mean honest across years.

Verdict: **Fully functional**

Evidence class: source-verified
