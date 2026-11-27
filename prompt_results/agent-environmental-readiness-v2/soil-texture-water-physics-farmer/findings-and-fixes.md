# Findings and fixes — soil-texture water physics farmer

Severity-ranked, source-verified findings.

## H-1 (High) — Production soil update bypasses texture-limited infiltration
**Evidence:** `src/farmbench/engine/soil.ts#updateSoilWithFlux:501-508` only uses `infiltrationCapacityMm(texture, OM)` when `update.hours` is supplied; otherwise it caps infiltration at a flat 50 mm. The sole production caller `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:266-272` passes no `hours`.
**Why blocking:** the central "texture sets infiltration" mechanic advertised in `lat.md/crops.md#Soil` does not affect the live soil water pool.
**Fix:** derive `hours` from `AGRONOMY_TICKS_PER_DAY` (`agronomy.ts:240`, 4 ticks/day → 6 h/tick) and pass it in the `updateSoilWithFlux` call, or move to one daily call with `hours: 24`; record the comparability impact per `README.md:50`.

## M-1 (Medium-High) — Texture properties are exposed without an evidence/status flag
**Evidence:** `observe-views.ts:1846-1862` publishes capacities and rates; `lat.md/crops.md#Soil` calls them "provisional". No `evidenceStatus` accompanies the values.
**Fix:** attach `evidenceStatus: 'provisional'` to the texture-derived fields in `FieldObservation` and `get_field_status`.

## M-2 (Medium) — `waterStress` is advisory, not the settlement channel
**Evidence:** `src/farmbench/engine/soil.ts#waterStress:620-627` is read only for `legacyWaterQuality` (`agronomy.ts:1435`), automation (`automation.ts:409`) and spatial cell ticks; live stress is `yield.ts#etDeficitYieldFactor:293`.
**Fix:** label the legacy field explicitly in observation (`legacyWaterQuality`) and document that `lat.md/crops.md#Yield and harvest` already does.

## M-3 (Medium) — Texture's main settlement effect is the class ceiling, not physics
**Evidence:** soil class multiplier reaches `yield.ts#yieldPotential` via `crop-completion.ts:750, 947-949`; hydraulic conductivity/infiltration are not used for soil water (H-1).
**Fix:** after H-1, publish a texture-only (class held constant) counterfactual so the agent can price water physics separately from grading.

## L-1 (Low) — No profitability proof for texture-aware scheduling
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 unprofitable; no lens counterfactual.
**Fix:** publish a fixed-seed sand-vs-clay irrigation counterfactual.

## Verified as working
Texture seeds real field capacity/wilting point (`soil.ts:189-215, 263-270`); hydraulic conductivity/infiltration are computed and exposed (`soil.ts:273-297`, `observe-views.ts:1849-1862`); water holding drives live ET-deficit stress (`yield.ts:293`, `agronomy.ts:1432-1435`); trafficability gates work (`soil.ts:400-472`, `agronomy.ts:955-970`); texture influences ponding (`agronomy-field-weather.ts:326-330`).
