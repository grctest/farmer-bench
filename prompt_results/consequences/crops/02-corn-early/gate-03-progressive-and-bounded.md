# Gate 03 — Progressive and bounded — corn_early

Gate statement: hybrid losses worsen with delay and exposure under the hybrid's own calibrated tiers, clamps, and integer settlement.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Increasingly late plantings; unmanaged disease; lengthening wet storage |
| Registration/availability predicate | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor('corn_early', day)` |
| Engine mutation | Own window 105–125 with late tiers from day 126 (0.005/day) and day 141 (0.015/day) — distinct from full-season `corn`; disease via `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor`; drought via aliased Ky (`WATER_STRESS_KY` maps `corn_early→corn`) |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Timing factor, disease loss, moisture, `wetHoldingHours`, grade; integer bushels |
| Observation/alert | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Recovery action | Replant economics `#replantEconomics`; drying `#estimateDrying`; both bounded |
| Buyer/disposal gate | Grade ladder via `src/farmbench/engine/grade-discounts.ts` at the hybrid ceiling |
| Ledger/NAV settlement | Once-only ledger; invariants `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass (prior collapse-to-`corn` defect resolved: `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop` now returns `'corn_early'`).
Evidence class: source-verified.
