# Gate 09 — Settled and durable

Lots, cull, fuel, repair, cash, receivables, liabilities, and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest, haul, store, cull, repair, and sale tools post through one ledger path | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Registration/availability predicate | Deterministic lot ids and harvest-delay stamps stop duplicate settlement | `src/farmbench/engine/crop-completion.ts#harvestDelayDays`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Handler | Completion and demand handlers are single-shot on order/lot ids | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` |
| Engine mutation | Integer units/cents math on every lot, cull, fuel, and fee move | `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` |
| Scheduler/Night caller | Dual hooks share idempotency keys across Night and completion | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Persisted state | Cull history, holding clocks, cooler state, and repair debt persist | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Observation/alert | NAV breakdown and balance-sheet views read posted truth | `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport` |
| Recovery action | Repair jobs open, order parts, and complete with single postings | `src/farmbench/engine/shop.ts#orderParts`, `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Saleable and demand-cap gates deterministic on replay | `src/farmbench/engine/elevator.ts#assertLotSaleable` |
| Ledger/NAV settlement | Ledger, NAV, forced-liquidation NAV, scoring, and invariants hold | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
