# Gate 02 — Immediate and stateful (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 2 passes only when the first material effect changes persisted stand stage, cut counter, pollination, soil or water, inventory quantity, flower grade or vase life, demand settlement, or liability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | In-window cut mints a graded bunch lot; out-of-window cut is gated | src/farmbench/engine/flower-contract.ts#flowerHarvestReady |
| Registration/availability predicate | Flower cutter work order availability via registry | src/farmbench/tools/registry.ts#availableToolsForState |
| Handler | Completion handler applies cut and grade | src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion |
| Engine mutation | Cut counter increments; lot grade stamped from state | src/farmbench/engine/flower-quality.ts#flowerHarvestGrade; src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality |
| Scheduler/Night caller | MISSING — no dedicated Night cut scheduler; cuts are work-order driven, nightly decay is the only Night mutation | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | Stand stage, GDD, cut counter, inventory lot with grade and vase life | src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear |
| Observation/alert | Grade and vase-life observation after cut | src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation |
| Recovery action | Re-cut is bounded by remaining windows only | src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows |
| Buyer/disposal gate | Lot enters florist cap accounting only after mint | src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom |
| Ledger/NAV settlement | Cut labour charged; growing value updated | src/farmbench/engine/crop-completion.ts#flowerCutHoursForAcres; src/farmbench/engine/crop-valuation.ts#growingCropValueCents |

Verdict: Partially functional

Evidence class: source-verified
