# Gate 09 — Settled and durable (Cherry orchard (`cherry`))

Gate 9 passes only when care, harvest, sale, and removal ledger lines, lot removal, cash, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Care, harvest, sale, and removal each settle financially | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries |
| Registration/availability predicate | Idempotency guards block duplicate harvest and sale | src/farmbench/runner/dispatcher.ts#invokeTool |
| Handler | Duplicate care, harvest, sale retry, and removal retry must not double-post | src/farmbench/engine/perennial-blocks.ts#harvestBlock; src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot; src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Engine mutation | Lot removal consumes integer quantity | src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity |
| Scheduler/Night caller | Night finance ordering preserved across replay | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Persisted state | Ledger lines, lot removal, cash, receivables, liabilities, NAV | src/farmbench/engine/scoring.ts#computeNav |
| Observation/alert | Post-settlement views reconcile care, lots, cash, and NAV | src/farmbench/engine/observe.ts#buildObservation |
| Recovery action | No recovery path re-mints removed lots or salvage | src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Buyer/disposal gate | Single sale per lot; single salvage release per structure | src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Ledger/NAV settlement | Lines survive snapshots, replay, and year rollover | src/farmbench/engine/scoring.ts#forcedLiquidationNav |

Verdict: Partially functional

Evidence class: source-verified
