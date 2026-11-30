# Gate 3 — Progressive and bounded (sorghum)

Sorghum frost, drought, heat, disease, moisture and spoilage losses worsen with exposure under clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Exposure accrues through Night passes, not new orders; no public tool reverses frost kill, heat loss, or mould grade once written except bounded recovery. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability predicate | Night systems run unconditionally once a stand/lot exists; degradation needs no predicate beyond existence. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Handler | `advanceStandDayWithClimate` composes daily stress; `advancePestPressure` advances disease; `advanceWetHoldingClocks` advances bin decay. | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Engine mutation | Late-plant immaturity + Oct frost via `frostKillFactor`/`plantingDateYieldFactor`; boot drought via the explicit `WATER_STRESS_KY.sorghum` 0.65 band (flatter than corn 1.3) through `etDeficitYieldFactor`; heat only above the 38 °C ceiling via `floweringHeatYieldFactor` + `gddForDay` capping; disease via `diseaseSeverityYieldFactor`; standing-crop decay via `shatterLossFactor`/`lodgingLossFactor` + `moistureCoupledHarvestLossPct`; bin decay via `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binSpoilageLossBu`. MISSING — `lodgingLossFactor`/`waterStressFactor` aliases are unwired, recorded in findings. | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Scheduler/Night caller | `runTick` → agronomy → storage-logistics applies bounded daily decrements with integer-bushel settlement. | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand GDD/stage, `infectionPressure`, lot `moisturePct`/grade, `wetHoldingHours` degrade monotonically; frost-killed/heat-struck tissue never self-heals. | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Observation/alert | `waterStressKyDiagnostics` quantifies the 0.65-band loss (with `etWaterQualityCounterfactual` where applicable); storage readouts disclose decay before refusal. | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Drying/aeration (`estimateDrying`, bin-entry gating) halts moisture decay but never restores killed stand, heat loss, or mould grade. | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/drying.ts#binEntryAllowed` |
| Buyer/disposal gate | Degraded grade flows into `settledLotPriceCents` through `GRADE_DISCOUNTS`; committed sorghum bands (gate 14%, severe 18%) bound the dock. | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Yield/grade loss reduces `harvestToInventory` quantity and ticket value once; no double-debit on repeated Nights. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Partially functional
Evidence class: source-verified
