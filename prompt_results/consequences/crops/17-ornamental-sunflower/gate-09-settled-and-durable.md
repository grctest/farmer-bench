# Gate 09 — Settled and durable (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 9 passes only when seed, labour, cooler energy, lot removal, cash, receivables, and NAV post exactly once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Care, cut, hold, sale, and disposal each settle financially | src/farmbench/tools/registry/storage.ts#holdFlowers |
| Registration/availability predicate | Idempotency keys guard duplicate completion and retry | src/farmbench/runner/dispatcher.ts#invokeTool |
| Handler | Duplicate cut completion and demand retry must not double-post | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Engine mutation | Lot removal is integer bunches with safe rounding | src/farmbench/engine/flower-contract.ts#FLOWER_STEMS_PER_BUNCH |
| Scheduler/Night caller | Night settlement ordering preserved across replay | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | Inventory removal, cash, receivables, NAV | src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity |
| Observation/alert | Post-settlement views reconcile bunches, cash, and NAV | src/farmbench/engine/observe.ts#buildObservation |
| Recovery action | No recovery path may re-mint removed bunches | src/farmbench/tools/registry/storage.ts#holdFlowers |
| Buyer/disposal gate | Single settlement key per crop, year, and day | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Ledger/NAV settlement | Ledger lines and NAV survive snapshots, replay, and rollover | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav |

Verdict: Partially functional

Evidence class: source-verified
