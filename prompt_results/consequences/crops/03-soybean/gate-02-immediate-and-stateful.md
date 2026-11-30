# Gate 2 — Immediate and stateful (soybean)

The first effect of a neglected or mistimed soybean action changes persisted stand, pollination, field/pest, work-order or lot state, including the legume N credit.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant, spray, harvest, store and specialty-contract tools publish schemas with field id, `cropId: soybean`, optional `varietyId` and IP programme id. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Registration/availability predicate | Field tools visible on `F-001`; apiary/specialty tools gated by their domains in `availableToolsForState`. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `applyCropWorkOrderCompletion` settles the work order keyed by id; harvest completion invokes the N-credit bank and lot creation. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-completion-harvest.ts` |
| Engine mutation | Stand/pollination: `canonicalPollinationFactor` (soybean sensitivity 0.25, range [0.9625, 1.0375]) multiplies harvest quality; `beeHazardYieldFactor` penalises a bloom spray with foraging colonies; `advancePestPressure` writes `infectionPressure`; harvest banks `applyNutrients(... nitrogenKgHa: 40 × 1.12085)` unless the previous crop was also soybean. | `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`, `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` |
| Scheduler/Night caller | `createAgronomySystem` advances stand/soil/pest nightly; `runNightDomainPasses` keeps owner-only fields advancing. | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` |
| Persisted state | `F-001.cropStand`, `F-001.soil.nitrogenKgHa`/`nitrateNitrogenKgHa`, `infectionPressure`, `weedSeedbank`, and a graded lot persist. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Observation/alert | `pestObservationAlerts`, `predictedFloweringDayFor`, `grainStorageRiskReadout` and `noticeEnablingTool` disclose the mutated state. | `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Replant, corrective spray, drying/aeration mutate the same persisted fields rather than restoring a snapshot. | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Harvest lot keeps `cropId: soybean`; `effectiveGradeForLot` (with the soybean grain-handling profile) and specialty gates read persisted truth. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Seed costs post at binding; N credit is a soil-state mutation with a ledger memo, not a cash mint; NAV values stand/lot. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Immediate-state verdict: the N credit is a real soil mutation at harvest completion, guarded so consecutive soybean does not stack a second credit; pollination and bee-hazard effects are real multipliers in harvest quality. No credit is ever minted as cash at the act of harvest.

Verdict: Fully functional
Evidence class: source-verified
