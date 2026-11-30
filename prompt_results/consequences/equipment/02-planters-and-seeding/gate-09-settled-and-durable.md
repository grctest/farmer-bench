# Gate 9 — Settled and durable (planters and seeding)

Seed, fuel, repair, labor, crop inventory, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Planting advance/complete are single-posting transitions | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder` |
| Registration/availability | Completion guarded against duplicate posting | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Handler | Night fire/spill/calibration settlement runs once per tick | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | Shop completion posts parts/labour once | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Scheduler/Night caller | Carry-over resumes without duplicating completed effects | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Seed consumption via catalog populations is integer | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` |
| Observation/alert | Fire cleanup cash gate prevents negative-cash mint | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` |
| Recovery action | Lay-up cost posts once; draw-back free of second charge | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up/draw entries |
| Buyer/disposal gate | Auction/sale settlement posts once | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Deterministic scoring on persisted state | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
