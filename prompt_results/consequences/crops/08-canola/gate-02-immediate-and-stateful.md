# Gate 2 — Immediate and stateful

The first material canola effect must change persisted stand, pollination, field or lot state, in the catalog's bushel/pound conventions.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` canola, `manage_bees`, `manage_storage`, harvest order. | `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Domain/phase filters; work orders bound before charge. | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` |
| Handler | `applyPlantCompletion` writes stand with 1,100 GDD target and 0.65 stand haircut on realised yield. | `engine/crop-completion.ts:884-909`, `engine/phenology.ts#createCropStand` |
| Engine mutation | `soilTemperatureGate` cold refusal; `crustingEmergenceLossFraction` from rain; `pollinationFactor` at min when no hives. | `engine/timing-curves.ts#soilTemperatureGate`, `#crustingEmergenceLossFraction`, `engine/bees.ts#pollinationFactor` |
| Scheduler/Night caller | `createAgronomySystem` folds daily stress into `cumulativeQuality`. | `engine/agronomy.ts#createAgronomySystem`, `engine/tick.ts#runTick` |
| Persisted state | `stand.cropId='canola'`, `stand.crustLossPct`, `stand.qualityHistory`, `lot.grade`. | `engine/state/field-state.ts` |
| Observation/alert | Crust/replant and frost alerts carry field ids and enabling tools. | `engine/observe-alerts.ts`, `engine/timing-curves.ts#replantTriggered` |
| Recovery action | Replant is justified by threshold 270,000 plants/acre. | `engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | IP spec gate uses state-derived `passedSpec`; no caller label upgrades. | `engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | `growingCropValueCents` marks standing crop; lot priced at 1,050¢/bu. | `engine/crop-valuation.ts#growingCropValueCents`, `engine/crop-completion-harvest.ts:1184` |

The no-legume-credit claim is immediate and stateful in the negative sense: `refinedRotationQualityFactor` skips the ×1.02 predecessor bonus for canola (`rotationQualityCreditEligibleSuccessor('canola') === false`, `crop-quality.ts:619-658`), `field-history.ts#legumePredecessorQualityCredit` uses the same predicate, and `legumeNCreditForCrop('canola') = 0` because `LEGUME_N_CREDIT_LB_AC` has no canola key. No soybean/alfalfa/cover predecessor can bank a credit on a canola stand.

Verdict: Fully functional. Evidence class: source-verified.
