# Gate 03 — Progressive and bounded — winter_wheat

Gate statement: stand, disease, moisture, and spoilage losses worsen with exposure under clamps and integer settlement; un-vernalized stands never mint grain.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Increasingly late autumn plantings; warm autumns; wet head-emergence; lengthening storage |
| Registration/availability predicate | Calibrated autumn tiers (`winter_wheat` DOY 244–263, late 0.005/0.01 per day); `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` family |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` → `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor('winter_wheat', day)` |
| Engine mutation | Vernalization gate holds flowering/grain-fill/mature at `vegetative` while `vernalizationProgress < 1`; Ky loss at boot–anthesis (`etDeficitYieldFactor` over `WATER_STRESS_KY`); shatter/sprout (`#shatterLossFactor`, `#moistureCoupledHarvestLossPct`); DON overlay (`src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk`); seed aging (`#germinationDecayPctPer30Days`) |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Persisted state | Chill hours, stage, yield factor, DON risk, moisture, grade; integer bushels |
| Observation/alert | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Recovery action | Bounded replant/spray/drying with residuals |
| Buyer/disposal gate | Grade ladder + DON/sample refusal |
| Ledger/NAV settlement | Once-only posts; invariants hold |

Verdict: Pass (advisory note: `waterStressFactor` is advisory-only; live heading drought is the Ky path)
Evidence class: source-verified.
