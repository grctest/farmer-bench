# Flowering-heat / shatter farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** Stage-specific flowering heat and calibrated shatter are wired into bushels and cash, and flowering day is published, but the main grain heat thresholds are unreachable on the example seeds, there is no tool to steer a sowing date against a heat forecast, and the profit counterfactual is a synthetic yield injection.

Lens: heat at anthesis cutting grain set and late-season dryness driving shatter loss before harvest. Persona: fixed seed `"1"`, 365-day tool-call season, no live provider. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes I ran with Node 26 type-stripping (no `bun`). No source, `lat.md/`, golden or reference artifacts changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Flowering day and weather visible; no heat-at-bloom or shatter-risk read.
- [stage-2-stage-tracking.md](stage-2-stage-tracking.md) — GDD reaches flowering for spring crops; stage is real.
- [stage-3-planting-steer.md](stage-3-planting-steer.md) — Flowering date is derived from sowing, but no heat-forecast steering tool.
- [stage-4-flowering-heat.md](stage-4-flowering-heat.md) — Factor live; corn/soybean 35 °C gate unreachable on seeds 1–3.
- [stage-5-late-dryness-and-shatter.md](stage-5-late-dryness-and-shatter.md) — Weather-driven moisture → shatter factor → bushels.
- [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) — Heat/shatter factors reach real bushels and lot value.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; lens counterfactual is a 160-vs-60 bu/ac injection.

## Key design docs

`lat.md/crops.md#Planting timing and weather losses`, `lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Daily weather`, `lat.md/season-workflows.md`, `lat.md/tool-domains#Schema fallbacks`, root `README.md`.

## Key symbols

`timing-curves.ts#floweringHeatYieldFactor`, `#FLOWERING_HEAT_RULES`, `#floweringHeatFactor`, `#shatterLossFactor`; `phenology.ts#stageForGdd`, `#predictedFloweringDayFor`; `agronomy.ts#createAgronomySystem`, `HEAT_DOME_REQUIRED_HOT_DAYS`; `crop-zones.ts#floweringHeatGroup`; `calibrated-weather.ts#CALIBRATED_EXTREMES`, `#CALIBRATED_DRYDOWN`; `crop-completion.ts#estimateHarvestMoisture`; `observe.ts#FieldObservation`.

## What works (source-verified)

`FLOWERING_HEAT_RULES` publishes per-crop thresholds and loss bands (`timing-curves.ts:595-653`); agronomy applies `floweringHeatYieldFactor` only at `stage === 'flowering'` and kills the stand after the calibrated hot-day streak (`agronomy.ts:1310-1324,1404-1415`); `predictedFloweringDay` is published (`observe-views.ts:2026-2028`); `shatterLossFactor` is applied at harvest (`crop-completion.ts:1647-1665`) using weather-driven harvest moisture (`:551-620`).

## What is broken (source-verified / probed)

`floweringHeatFactor` (`timing-curves.ts:269-280`) has no production caller; `[runtime-probed]` seed `"1"` maxT 32.8 °C with only 3 days ≥32 and 0 days ≥35/36/38, so corn/soybean/sorghum/sunflower bloom heat never fires; `get_planting_thermal_advice` is a phantom tool; harvest moisture uses `dailyWeather` rather than the regime-aware `weatherForRunDay`. See [findings-and-fixes.md](findings-and-fixes.md).
