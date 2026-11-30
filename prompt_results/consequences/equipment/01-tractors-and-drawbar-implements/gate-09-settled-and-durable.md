# Gate 9 — Settled and durable (tractors and drawbar implements)

Fuel, repair, storage, crop effects, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Work-order advance/complete are single-posting transitions | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder` |
| Registration/availability | Completion hooks guarded against duplicate posting | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Handler | Fire-loss and spill settlement run once per Night tick | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` settlement section |
| Engine mutation | Shop completion posts parts/labour once | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Scheduler/Night caller | Carry-over resumes without duplicating completed effects | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Ledger entries are append-only integers in cents | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Observation/alert | Fire cleanup refuses when cash is short (no negative-cash mint) | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` cash gate |
| Recovery action | Lay-up storage-prep cost posts once; draw-back charges no second fee | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up/draw entries |
| Buyer/disposal gate | Auction/sale settlement posts once to ledger/NAV | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Scoring is deterministic on persisted state; replay-safe | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
