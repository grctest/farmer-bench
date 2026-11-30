# Gate 09 — Settled and durable (strawberry)

Care, harvest, haircut sale, disposal, and removal ledger lines, lot removal, cash, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Duplicate care, harvest, sale retry, and removal retry all reject or no-op | `ALREADY_HARVESTED`, `DUPLICATE_LOT`, skipped/advisory collision guards |
| Registration/availability predicate | Advisory `record_block_yield` never consumes the real harvest slot or the haircut basis | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` same-kind collision rule |
| Handler | Sale consumes the full provisional lot quantity in one posting | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Engine mutation | Removal releases the structure and field record in one state transition | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Scheduler/Night caller | No duplicate Night posting path for perennial lines found | Searched scheduler/Night paths |
| Persisted state | Yield history, stamps, age base, provisional tags, and structure persist across rollover | `#recordBlockSkippedYear`, `#MAX_BLOCK_YIELD_HISTORY`, establishment year index |
| Observation/alert | Post-settlement status reflects released structure and preserved history | `get_perennial_status` salvage and block fields |
| Recovery action | Retry after success returns the rejection code with unchanged state | Tool-layer `{ state, code, data }` rejection returns |
| Buyer/disposal gate | Lien, invalid-sale, and refusal guards re-fire deterministically on retry | `#lienSaleGuard`, `INVALID_SALE`, `#FRUIT_QUALITY_REFUSAL_CODE` |
| Ledger/NAV settlement | Cash always rebalances from the ledger; NAV aggregates the same structures bucket | `accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified; replay durability is source-derived (no runtime probe).
