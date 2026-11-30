# Gate 9 — Settled and durable (loaders/attachments)

Fuel, repair, labor, violations, cash, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover; construct effects are stamp-guarded against double application.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All charging tools route through the ledger; duplicate submissions re-hit the same idempotency stamps | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Registration/availability predicate | `lastConstructWorkOrderId`/`lastConstructMachineId` equality guards re-application; storm/flood events apply once per event | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (lines 871-872, 937, 973) |
| Handler | Single canonical construct writer per asset kind | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#applyInfrastructureConstruction` |
| Engine mutation | Ledger entries appended once per effect; NAV recomputed from persisted state, never accumulated by event replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |
| Scheduler/Night caller | `runTick` folds Night effects once; retry/reflection paths re-check stamps | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Ledger, cash, receivables, liabilities, asset/machine/field state all snapshot-persisted | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation/alert | Settlement readouts (`scoreFarmRun`) reflect posted entries only | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Recovery action | Repair/rework post their own entries once; no double-charge or double-heal path found | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Sale proceeds settle once through `auctionSettlement` into the same ledger | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | This gate's subject: exactly-once posting under duplicate hooks and replay, verified by stamp guards + invariant checks | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

No double-pay, double-remove, double-score or duplicate-liability path was found in the traced seams.

Verdict: **Fully functional**

Evidence class: source-verified
