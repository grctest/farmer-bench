# Gate 09 — Settled and durable (grape vineyard block)

Care, harvest, sale, and removal ledger lines, lot removal, cash, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Duplicate care/harvest/sale/removal attempts return codes, not postings | `PRECONDITION_FAILED`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`, `NO_PERENNIAL_BLOCK` (post-removal) |
| Registration/availability | One real harvest record per year; advisory never consumes the slot | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` collision rules |
| Handler | Sale consumes the full lot quantity exactly once | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` in `#sellPerennialFruitLot` |
| Engine mutation | Skipped-year backfill writes each missing year at most once | `src/farmbench/engine/perennial-blocks.ts#backfillSkippedYears` (covered/marked checks) |
| Scheduler/Night caller | No scheduler double-post path; wear is a basis adjustment, not a posting | `src/farmbench/engine/perennial-blocks.ts#removeBlock` (salvage from persisted resale) |
| Persisted state | History capped at four; removal deletes the block, keeps no phantom | `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY`; `#removeBlock` field rewrite |
| Observation/alert | Ledger memos name block, field, and year for audit | `Dormant pruning: …`, `Perennial fruit sale: … (FRUIT-…)`, `Perennial block removal: …` |
| Recovery action | Disposal consumes the lot once with one loss posting | `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` |
| Buyer/disposal gate | Lien and refusal gates evaluated pre-posting on every attempt | `SALE_REQUIRES_LIEN_RELEASE`; `QUALITY_REFUSED` |
| Ledger/NAV settlement | Cash/NAV recomputed from ledger; replay replays codes, not cash | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; `#forcedLiquidationNav` |

Verdict: Pass

Evidence class: source-verified; replay durability not runtime-probed (see verification.md).
