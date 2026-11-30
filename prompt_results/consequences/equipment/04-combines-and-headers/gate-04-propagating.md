# Gate 04 — propagating

Propagating — consequences reach affected neighbors, cohorts, fields, shared facilities, workers, equipment, buyers and liabilities through the real coupling path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest + unload + haul coupling across combine/header/truck/bin/dryer | `unload_grain` + haul work orders |
| Registration/availability predicate | Working-header resolution binds paired header to combine | `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId` |
| Handler | Combine loss applier + harvest-to-inventory fan out to lots/storage | `src/farmbench/engine/machinery-system.ts#applyCombineLoss`; `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Engine mutation | Stone bruise/dockage, moisture coupling, mycotoxin risk spread into storage | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Scheduler/Night caller | Shared crew/capacity consumption starves parallel harvest/haul when header fails | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | Lots, bins/dryer fills, truck slots, worker/contractor assignments | lot + storage + capacity state |
| Observation/alert | Storage-heating, contamination and capacity-starvation observations | storage/capacity alerts |
| Recovery action | Second truck, custom harvest, dry/aerate, dispose | cross-entity recovery |
| Buyer/disposal gate | Mixed/contaminated lots gated at every outlet | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Each spread effect posts once (loss, drying, haul fee) | once-only spread postings |

Verdict: Partially functional

Evidence class: source-verified
