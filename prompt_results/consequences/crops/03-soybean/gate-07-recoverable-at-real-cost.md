# Gate 7 — Recoverable at real cost (soybean)

Replant, hive-safe spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage and no free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` with `replant:true`, `spray_field`, `irrigate_field`, drying/aeration and specialty document tools publish cost schemas. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry-work-order-planting.ts` |
| Registration/availability predicate | `isBoundWorkOrder` gates seed spend; `bloomSprayHiveRisk` flags but does not silently block a flowering spray, so the agent pays for a risky choice knowingly. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/engine/bees.ts#bloomSprayHiveRisk` |
| Handler | `applyCropWorkOrderCompletion` applies paid replant/spray/fertilize effects keyed by order id; `applySprayWorkOrder` grades the pass. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Engine mutation | `replantTriggered`/`replantEconomics` price the pass; `sprayCoverageEfficacy`/`applySprayDriftComplaints` grade it; `estimateDrying`/`aerationEquilibriumMoisturePct` lower moisture and clear the soybean wet clock via the 11–13% profile. | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Scheduler/Night caller | Bound orders run via scheduler; `clearWetClockIfDry` runs in drying, automation and night passes. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Persisted state | A replant reopens the stand but keeps field history, seedbank, pathogen pressure and any previous N credit; drying writes lower moisture and cleared clock. | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Observation/alert | `noticeEnablingTool`, `replantEconomics`, `grainStorageRiskReadout` and hive alerts surface paid options. | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Bounded by `MAX_DRYER_BUSHELS_PER_CALL` and `MAX_DRYING_AIR_TEMP_C` 60 °C; IP cleanout logs are paid dated records; cracked beans cannot be restored by a label. | `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL`, `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Buyer/disposal gate | A dried lot still faces `effectiveGradeForLot`; a sample lot stays sample while the index ≥50. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Ledger/NAV settlement | Seed, spray, hive rental, drying and freight post once; `settleAgronomyCharges` uses a single-writer marker. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |

Anti-free-recovery: each action is a paid order; no path restores a failed stand to undamaged yield, erases field history/pressure, mints a second N credit, or upgrades a cracked/sample lot without a real state change.

Verdict: Fully functional
Evidence class: source-verified
