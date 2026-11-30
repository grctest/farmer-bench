# Gate 4 — Propagating (soybean)

Soybean failure reaches neighbours, the following corn/alfalfa rotation, shared machines/crew, apiaries, bins and specialty buyers through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A soybean plant/spray/order consumes shared planter/sprayer/crew; apiary pollination and specialty-contract tools publish schemas. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` |
| Registration/availability predicate | Capacity from fleet/payroll via `capacityResourcesForState`; apiary contracts gated by hive presence. | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `applyCropWorkOrderCompletion` writes field state; harvest completion banks the N credit into `F-001` soil and clears the stand. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-completion-harvest.ts` |
| Engine mutation | The successor crop reads credited soil N through `applyCropNutrientUptake`; `rotationPathogenPressure` charges consecutive soybean; `advanceWeedSeedbank` and drift complaints reach neighbours; bee-hazard and `activePollinationContractColonyIds` couple apiaries to harvest quality. | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` |
| Scheduler/Night caller | Night agronomy advances all fields; `refinedRotationQualityFactor` applies at successor harvest; specialty settlement reads IP documents. | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` |
| Persisted state | Field history, soil N, seedbank, pathogen pressure, apiary contracts, bin lots and specialty documents persist. | `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | `pestObservationAlerts`, `bloomSprayHiveRisk`-driven hive alerts and `noticeEnablingTool` surface propagation and enabling tools. | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Corrective spray (with hive guard), rotation away from soybean, weeding and truthful IP cleanout logs are paid actions. | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` |
| Buyer/disposal gate | `ip_soybean`/`high_oleic_soybean` require seed SKU, isolation, cleanout and off-type sample; `identityPreservedSettlementCents` pays premium only when gates pass. | `src/farmbench/engine/specialty-contracts.ts#offTypeToleranceMet`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Ledger/NAV settlement | N credit is a soil/ledger memo without cash mint; `contractSettlementMode` applies `CONTRACT_FALLBACK_FACTOR` 0.8 to labelled soybean without a signed contract at harvest; costs post once. | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Propagation verdict: both roles reach real successors. The N credit is credited once per crop-year (`crop.id === 'soybean' && previous !== 'soybean'`) and the rotation quality factor reads only the last four seasons; consecutive soybean raises pathogen pressure without stacking the credit.

Verdict: Fully functional
Evidence class: source-verified
