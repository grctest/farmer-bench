# Gate 9 — Settled and durable (combines and headers)

Harvest lots, fuel, repair, drying/storage, sales, receivables, liabilities and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Harvest advance/complete are single-posting transitions | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (committed-artifact), `#completeWorkOrder` (committed-artifact) |
| Registration/availability | Loss-applied flag plus deterministic lot ids block duplicates | `src/farmbench/engine/harvest.ts#hasCombineLossApplied`, `#harvestToInventory` |
| Handler | Harvest completion posts lots, ledger and post-harvest effects once | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Shop completion posts parts/labour once | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Scheduler/Night caller | Night combine-loss application skips already-settled lots | `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (local; `hasCombineLossApplied` check) |
| Persisted state | Ledger append-only integer cents | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Observation/alert | Fire cleanup cash gate prevents negative-cash mint | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup` |
| Recovery action | Unload/repair/dry each post once; no double settlement | `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry` |
| Buyer/disposal gate | Auction/sale settlement posts once | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Deterministic scoring on persisted state | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
