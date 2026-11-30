# Gate 3 — Progressive and bounded (winter wheat)

Winter-wheat stand, disease, moisture and spoilage losses worsen with exposure under clamps and integer settlement, and never reset spontaneously.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Exposure accrues through Night passes (`end_day`), not new orders; no public tool reverses chill deficit or DON once written except bounded recovery. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability predicate | Night systems run unconditionally once a stand/lot exists; degradation needs no availability predicate beyond existence. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Handler | `advanceStandDayWithClimate` composes daily GDD/chill/stress; missed-spray pressure advances via `advancePestPressure`. | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Engine mutation | Thin/late stands lose via `frostKillFactor` and `plantingDateYieldFactor`; boot–anthesis water loss via `WATER_STRESS_KY` small-grain band (`boot_anthesis` 1.3); head disease via `diseaseSeverityYieldFactor`; standing-crop loss via `shatterLossFactor` + `moistureCoupledHarvestLossPct`; bin loss via `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binSpoilageLossBu`. | `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Scheduler/Night caller | `runTick` → agronomy → storage-logistics Night clocks (`advanceWetHoldingClocks`) apply bounded daily decrements with integer-bushel settlement. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Chill hours, stand GDD/stage, `infectionPressure`, lot `moisturePct`/grade, and `wetHoldingHours` degrade monotonically; vernalization lock (`stageForStandGdd`) never self-cures without chill. | `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Observation/alert | `waterStressKyDiagnostics` quantifies Ky loss; storage readouts disclose rising mycotoxin/shrink before refusal. | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Drying/aeration (`estimateDrying`, `aerationEquilibriumMoisturePct`) halts moisture-driven decay but never restores lost chill, shattered grain, or DON grade. | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` |
| Buyer/disposal gate | Degraded grade/moisture/DON flows into `settledLotPriceCents` through `GRADE_DISCOUNTS`; bounds are the committed grain-handling bands (drying gate 13.5%, severe 16%). | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Yield/grade loss reduces `harvestToInventory` quantity and ticket value once; no double-debit on repeated Nights. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional
Evidence class: source-verified
