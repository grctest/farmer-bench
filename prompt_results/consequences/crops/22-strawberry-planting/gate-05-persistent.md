# Gate 05 — Persistent (strawberry)

Care stamps, yield history with skipped markers, block age, structure condition/resale, provisional tags, and unharvested status survive ticks, phases, and crop-year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Once-per-year guards key on `lastPruneYearIndex`/`lastThinYearIndex` versus clock year | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` |
| Registration/availability predicate | Year rollover does not clear stamps; next-year care requires the next window | `src/farmbench/engine/perennial-blocks.ts#inWindow`, year-index guards |
| Handler | Harvest backfills skipped-year markers for bearing years with no real record | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` backfill step |
| Engine mutation | Skipped markers persist as history entries excluded from the biennial mean | `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` |
| Scheduler/Night caller | No scheduled reset of stamps, history, age, tags, or unharvested status found | Searched scheduler/Night paths; no reset caller |
| Persisted state | History sliced to last 4; age from establishment year; provisional tags ride the lot | `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY`, `#harvestBlock` lot shape |
| Observation/alert | Stale stamps roll into next-year alerts with `nextOpenYearIndex` set forward | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | Prune clears only the frost stamp; care history, yield history, and tags are retained | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` patch shape |
| Buyer/disposal gate | Haircut and unhaircut value re-disclosed at sale from persisted lot tags | `#sellPerennialFruitLot` provisional data payload |
| Ledger/NAV settlement | Structure persists in NAV until removal; salvage uses worn resale, not original cost | `src/farmbench/engine/perennial-blocks.ts#removeBlock` salvage basis |

Verdict: Fully functional
Evidence class: source-verified, except nightly wear cited as committed-artifact (writer not independently traced).
