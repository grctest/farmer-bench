# Gate 3 — Progressive and bounded (oats)

Oats stand, disease, moisture and spoilage losses worsen with exposure under clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Exposure accrues through Night passes, not new orders; no public tool reverses frost kill, mould grade, or shrink once written except bounded recovery. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability predicate | Night systems run unconditionally once a stand/lot exists; degradation needs no predicate beyond existence. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Handler | `advanceStandDayWithClimate` composes daily stress; `advancePestPressure` advances cool-wet disease; `advanceWetHoldingClocks` advances bin decay. | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Engine mutation | Boot drought via `WATER_STRESS_KY` small-grain band; anthesis heat within the 29 °C ceiling via `floweringHeatYieldFactor`; head disease via `diseaseSeverityYieldFactor`; standing-crop decay via `shatterLossFactor` + `moistureCoupledHarvestLossPct`; bin decay via `mycotoxinRiskIndex`, `siloHeatingRisk`, `grainNightShrinkLoss`, `binSpoilageLossBu`. MISSING — `lodgingLossFactor` is an unwired alias (live path `lodgingStressFactor`), recorded in findings. | `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/yield.ts#lodgingStressFactor` |
| Scheduler/Night caller | `runTick` → agronomy → storage-logistics applies bounded daily decrements with integer-bushel settlement and `MAX_DRYER_BUSHELS_PER_CALL`-style clamps on recovery. | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand GDD/stage, `infectionPressure`, lot `moisturePct`/grade, `wetHoldingHours` degrade monotonically; frost-killed tissue never self-heals. | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Observation/alert | `waterStressKyDiagnostics` quantifies Ky loss; storage readouts disclose rising mould/shrink before feed-grade refusal. | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Drying/aeration (`estimateDrying`, `aerationEquilibriumMoisturePct`) halts moisture decay but never restores killed stand, shattered grain, or mould grade. | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` |
| Buyer/disposal gate | Degraded grade flows into `settledLotPriceCents` through `GRADE_DISCOUNTS`; committed oats bands (gate 13%, severe 16%) bound the dock. | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Yield/grade loss reduces `harvestToInventory` quantity and ticket value once; no double-debit on repeated Nights. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Partially functional
Evidence class: source-verified
