# Gate 7 — Recoverable at real cost (corn_early)

Hybrid replant, fungicide, drying/aeration and disposal are reachable, bounded and charged once with residual damage — subject to the unverified grain-handling alias gap.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` with `replant:true`, `spray_field`, drying/aeration and specialty re-certification tools publish cost schemas. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry-work-order-planting.ts` |
| Registration/availability predicate | `isBoundWorkOrder` gates seed charge on a bound/reserved order; the cheaper 9,408¢/ac hybrid seed prices the replant. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/engine/varieties.ts#varietiesForCrop` |
| Handler | `applyCropWorkOrderCompletion` applies the paid second pass keyed by order id; `applySprayWorkOrder` grades the corrective pass. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Engine mutation | `replantTriggered`/`replantEconomics` price the pass; `applyCropNutrientUptake` and `diseaseInfectionPressure` are the residual pressure; `estimateDrying` conserves dry matter. | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `src/farmbench/engine/diseaseInfectionPressure`, `src/farmbench/engine/drying.ts#estimateDrying` |
| Scheduler/Night caller | Bound orders run via scheduler; `clearWetClockIfDry` runs in drying, automation and night passes. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Persisted state | A replant reopens `cropStand` for `corn_early` but keeps field history, seedbank and pressure; drying lowers moisture. | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Observation/alert | `noticeEnablingTool`, `replantEconomics` and `grainStorageRiskReadout` surface paid options. | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Bounded by `MAX_DRYER_BUSHELS_PER_CALL` and `MAX_DRYING_AIR_TEMP_C` 60 °C; IP cleanout logs are paid, dated records. | `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL`, `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Buyer/disposal gate | A dried hybrid lot still faces `effectiveGradeForLot`; its wet clock, however, is not cleared because no `corn_early` grain-handling profile exists. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/drying.ts#clearWetClockIfDry`, `src/farmbench/catalog/data/grain-handling.json` |
| Ledger/NAV settlement | Seed, spray, drying and freight post once; `settleAgronomyCharges` uses a single-writer marker. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |

Gap: `MISSING — corn_early alias in [[src/farmbench/engine/drying.ts#clearWetClockIfDry]]` and `#effectiveGradeForLot`. Both look up profiles by exact `crop_id === lot.productId`; `catalog/data/grain-handling.json` publishes only `corn`, so an aerated/dried hybrid lot keeps `wetHoldingHours`, continues nightly `advanceWetHoldingClocks`, and can be re-graded `sample` despite successful paid drying. Fix is to alias `corn_early → corn` in those two lookups, matching `#marketCrop`, `#buildSettlementTicket` and `crop-completion-harvest.ts`.

Verdict: Partially functional
Evidence class: source-verified
