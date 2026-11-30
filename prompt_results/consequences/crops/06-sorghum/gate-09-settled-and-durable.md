# Gate 9 — Settled and durable (sorghum)

Seed, N, fuel, drying, inventory, receivables, liabilities and NAV post once and survive replay/year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Cost posts at binding (70k seeds/ac, 100 lb/ac N ref, fuel); revenue posts at sale; both ride `TOOL_REGISTRY` verbs with declared schemas. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | `isBoundWorkOrder` ensures only bound orders post; unbound drafts never touch the ledger. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` |
| Handler | Completion handlers post each leg once keyed by order id; reflection retry reuses the same key; wrong-header dockage posts once with the repair leg. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#headerMismatchOutcome` |
| Engine mutation | `harvestToInventory` mints the grain lot once (no straw lot for sorghum); `buildSettlementTicket` converts it to cash/receivable once at 450¢/bu truth. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Scheduler/Night caller | `runTick` orders completion → Night → ledger; `assertStateInvariants` guards quantity/safe-integer invariants at Night close. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Persisted state | Lots, receivables, liabilities and NAV persist across tick/phase/year and snapshot reload (`run_id, tick, state_hash` dedup). | `src/farmbench/engine/scoring.ts#computeNav` |
| Observation/alert | Pre/post-boundary `buildObservation` shows carried lots/liabilities without re-posting them. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Recovery charges (replant, spray, drying) post once via `settleAgronomyCharges`; replay cannot re-charge them. | `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |
| Buyer/disposal gate | Ticket haul uses deterministic `L-<order.id>-ELEV`; a second sale of the same lot finds no inventory. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | `postLedgerEntry` + `scoreFarmRun` post once and survive replay; no double-remove/double-score on retry. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Fully functional
Evidence class: source-verified
