# Gate 2 — Immediate and stateful (corn_early)

The first effect of a neglected or mistimed `corn_early` action changes persisted stand, field, pest/weed, work-order or lot state, with the hybrid's distinct identity intact.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant/spray/harvest/store tool schemas accept `cropId: corn_early` and an optional `varietyId: corn_early_95rm`. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/engine/varieties.ts#varietiesForCrop` |
| Registration/availability predicate | Field and specialty-market tools are registered; `ip_corn` identity documents are checked at sale time from state, not at registration. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Handler | `applyCropWorkOrderCompletion` writes stand/soil/lot effects keyed by order id; `resolveVarietyTraits` reads the 0.55 disease resistance and 0.96 yield factor from the SKU. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-completion.ts#resolveVarietyTraits` |
| Engine mutation | Chill/frost cuts stand via `frostKillFactor`; `diseaseSeverityYieldFactor` and `pestSettledValueFactor` apply the hybrid's higher disease susceptibility; harvest mints a `corn_early` lot at the 195 bu/ac ceiling. | `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Scheduler/Night caller | `createAgronomySystem` advances stand/pest daily; `advancePestPressure` includes `corn_early` in both corn disease groups. | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Persisted state | `F-001.cropStand.cropId = corn_early`, `gddTarget = 1250`, `infectionPressure`, soil N and lot `grade`/`moisturePct` persist. | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/crop-zones.ts` |
| Observation/alert | `pestObservationAlerts`, `predictedFloweringDayFor` and `grainStorageRiskReadout` expose the hybrid's pressure, earlier flowering and damp bin. | `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Paid replant/spray/dry mutate the same persisted fields; no alias restores a pristine hybrid stand. | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Hybrid lot keeps `productId: corn_early` at harvest (`cropId: crop.id` in `harvestToInventory`); sale pricing aliases to corn, but grade/moisture stay persisted lot truth. | `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/markets.ts#marketCrop` |
| Ledger/NAV settlement | 9,408¢/ac seed posts at binding; `computeNav` values the hybrid stand; `assertStateInvariants` checks state. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Immediate-state verdict: stand/pest/lot mutations are real and the hybrid identity is preserved where identity matters (`cropStand.cropId`, lot `productId`, trait lookup, GDD target). The 195 bu/ac ceiling is a catalog cap carried in the crop definition, not overwritten by any alias in the settlement path inspected.

Verdict: Fully functional
Evidence class: source-verified
