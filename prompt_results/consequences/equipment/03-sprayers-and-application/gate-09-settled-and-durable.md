# Gate 9 — Settled and durable (sprayers and application)

Product use, cleanup, repair, fines, crop sales, receivables, liabilities and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spray advance/complete are single-posting transitions | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder` |
| Registration/availability | Application completion guarded against duplicate settlement | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Handler | Night fire/spill/calibration settlement runs once per tick | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | Shop completion posts parts/labour once | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Scheduler/Night caller | Carry-over resumes without duplicating completed effects | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Ledger append-only integer cents | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Observation/alert | Fire cleanup cash gate prevents negative-cash mint | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` |
| Recovery action | Rinsate disposal and lay-up post once each | `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`, lay-up entry |
| Buyer/disposal gate | Auction/sale settlement posts once | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Deterministic scoring on persisted state | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
