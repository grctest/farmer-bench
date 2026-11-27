# Dryland water-stress farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** Soil water balance, stage-weighted ET-deficit yield factors and harvest settlement are live and mutate state, but the calibrated drought modifier never fires on the example seed, ET demand is crop-agnostic, and the profit counterfactual prices soil fertility rather than water stress.

Lens: dryland water stress — dry spells creating stage-weighted ET deficits that cut rainfed yield with no irrigation rescue. Persona: fixed seed `"1"`, 365-day tool-call season, no live model provider. Source-first audit with `[source-verified]` file/symbol evidence and `[runtime-probed]` probes executed with Node 26 type-stripping (no `bun` binary). No source, `lat.md/`, golden or reference artifacts changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Soil water/rain/ET visible; no explicit dry-spell outlook.
- [stage-2-water-balance.md](stage-2-water-balance.md) — Infiltration/drainage/ET genuinely mutate soil water each quarter-day.
- [stage-3-deficit-formation.md](stage-3-deficit-formation.md) — ETa/ETm deficit live; drought 1.5× ETm unreachable on seed 1.
- [stage-4-stage-weighted-sensitivity.md](stage-4-stage-weighted-sensitivity.md) — Ky table and stage mapping live; unmapped stages fall back to `overall`.
- [stage-5-rainfed-only-isolation.md](stage-5-rainfed-only-isolation.md) — No irrigation rescue, but `irrigated` arg is unused and events supply the only drought multiplier.
- [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) — Water channel reaches cumulative quality, bushels and lot value.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a soil N/P/K proxy.

## Key design docs

`lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Daily weather`, `lat.md/land-water#Drainage`, `lat.md/tool-domains#Schema fallbacks`, `lat.md/tool-catalog#Observation and memory`, `lat.md/validity#Calibration and performance`, root `README.md`.

## Key symbols

`yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `#waterStressFactor`, `#waterStressStageFor`, `#kyForCropStage`; `soil.ts#waterStress`, `#updateSoilWithFlux`; `agronomy.ts#etWaterQualityFactor`, `#createAgronomySystem`; `agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `observe.ts#FieldObservation`; `calibrated-weather.ts#CALIBRATED_EXTREMES`; `runner/lifecycle-drivers-environmental.ts#cropLens`/`soilLens`.

## What works (source-verified)

`updateSoilWithFlux` applies infiltration, gravity/tile drainage and ET to `soil.waterMm` (`soil.ts:491-612`) through the quarter-day flux (`agronomy-field-weather.ts:252-272`); `etWaterQualityFactor` converts ETa/ETm to a yield factor using the stage-keyed Ky table (`agronomy.ts:142-168`, `yield.ts:190-210,293-309`); the factor feeds `waterQuality` → nightly quality → biological yield (`agronomy.ts:1502-1507`, `phenology.ts:673-711`, `crop-completion.ts:1339-1345`); `waterStressKyStage`/`etDeficitFactor` are observed (`observe.ts:806-807`, `observe-views.ts:2029-2031`).

## What is broken (source-verified)

No drought event fires on seed `"1"` `[runtime-probed]`, so the `drought ? 1.5 : 1` ETm uplift and rain suppression never activate; `et0Mm` is temperature-derived and crop-agnostic (`weather.ts:354`); `waterStressFactor` is explicitly advisory with no production caller (`lat.md/crops.md#Yield and harvest`, source scan); the `irrigated` argument of `etWaterQualityFactor` is never read; sizing decisions have no soil-moisture input in `get_field_status` beyond `soilWaterMm`. See [findings-and-fixes.md](findings-and-fixes.md).
