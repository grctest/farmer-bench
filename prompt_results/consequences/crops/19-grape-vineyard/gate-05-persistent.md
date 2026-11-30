# Gate 05 — Persistent (grape vineyard block)

Care stamps, yield history (≤4), block age, structure condition/resale, and unharvested status survive their documented ticks, phases, and the crop-year boundary.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Prune/thin stamps keyed by year index persist until next year's work | `lastPruneYearIndex`, `lastThinYearIndex` in `src/farmbench/engine/perennial-blocks.ts#pruneBlock` / `#thinFruit` |
| Registration/availability | History capped at four entries, advisory and skipped flags preserved | `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY`; `#recordBlockYield` |
| Handler | Skipped-year markers persist and survive harvest backfill exactly once | `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear`; `#backfillSkippedYears` |
| Engine mutation | Skipped years excluded from biennial mean and slot by construction | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` history filter |
| Scheduler/Night caller | Structure resale wear persists; removal releases the written-down basis | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Persisted state | Block age derives from `establishedYearIndex`; no reset at day 365 | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` age term; `#perennialBlockView` |
| Observation/alert | Stale stamps roll into next year's overdue alerts | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | Frost-injury stamp persists until a paid prune clears it | `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury`; `#pruneBlock` |
| Buyer/disposal gate | Unsold lots persist as inventory; refused lots persist until disposal | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`; `#disposePerennialFruitLot` |
| Ledger/NAV settlement | Ledger/NAV snapshots carry block, structure, and lot state across rollover | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified; rollover replay not runtime-probed (see verification.md).
