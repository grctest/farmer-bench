# Gate 9 — Settled and durable (feed/milking)

Feed/milk removal, repair, dump, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover; duplicate scheduler completion, reflection retry, shop completion and replay cannot double-post.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All charging/removal tools route through the ledger with completion guards | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Registration/availability predicate | Completion gates (`herdWorkCompletionGate`) and shop/repair completion guards block double-apply | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Handler | Single canonical writers for milk settlement, dump loss, health outcomes, repair | `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents`, `#dumpedMilkLossCents`, `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Engine mutation | Ledger entries appended once per effect; NAV recomputed from persisted state | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |
| Scheduler/Night caller | `runTick` folds Night effects once; duplicate completion hooks re-check gates | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Feed/milk inventory, cash, receivables, liabilities, machine/herd/tank state snapshot-persisted | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation/alert | Settlement readouts reflect posted entries only | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Recovery action | Repair/health-work post their own entries once; no double-charge or double-heal found | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Sale/dump proceeds settle once through the same ledger | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | This gate's subject: exactly-once posting under duplicate hooks and replay, invariant-checked | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

No double-pay, double-remove, double-score or duplicate-liability path was found in the traced seams.

Verdict: **Fully functional**

Evidence class: source-verified
