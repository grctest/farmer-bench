# Gate 9 — Settled and durable (winter wheat)

Autumn costs, summer revenue, inventory, receivables, liabilities and NAV post once on both sides of the save boundary and survive replay.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Cost posts at autumn binding (seed/fertilizer/field-work); revenue posts at year-two sale; both ride `TOOL_REGISTRY` verbs with declared schemas. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | `isBoundWorkOrder` ensures only bound orders post; unbound drafts never touch the ledger. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` |
| Handler | Completion handlers post each leg once keyed by order id; reflection retry reuses the same key. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Autumn N/seed debit soil/inventory in year one; `harvestToInventory` mints grain + straw lots once in year two; `buildSettlementTicket` converts lots to cash/receivable once. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Scheduler/Night caller | `runTick` orders completion → Night → ledger; `assertStateInvariants` guards quantity/safe-integer invariants at Night close on both sides of day 365. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Persisted state | Autumn ledger, year-two lots, receivables, liabilities and NAV persist across the boundary and snapshot reload (`run_id, tick, state_hash` dedup). | `src/farmbench/engine/scoring.ts#computeNav` |
| Observation/alert | Pre/post-boundary `buildObservation` shows costs without revenue in year one and revenue without re-charging costs in year two. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Recovery charges (replant/spray/drying) post once via `settleAgronomyCharges`; replay cannot re-charge them. | `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |
| Buyer/disposal gate | Ticket haul uses deterministic `L-<order.id>-ELEV`; a second sale of the same lot finds no inventory. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | `postLedgerEntry` + `scoreFarmRun` post once; MISSING — a committed 730-day replay artifact proving no double-post of the split-year legs is absent (recorded in findings). | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Partially functional
Evidence class: source-verified
