# Findings and fixes — soil-texture water physics farmer (current re-audit)

Severity-ranked against current `src/`. Evidence: **S** source-verified, **R** runtime-probed, **A** committed-artifact.

## F-1 (High) — Production soil update bypasses texture-limited infiltration [S,R]
`soil.ts#updateSoilWithFlux:501-508` uses `infiltrationCapacityMm(texture, OM) × hours` only when `update.hours` is supplied; otherwise it caps infiltration at a flat 50 mm. The sole production caller `agronomy-field-weather.ts#settleFieldWeatherAndSoil:266-272` passes no `hours`. Runtime probe: clay capacity 6.18 mm/h; 100 mm precip gave 50.0 mm infiltration with no hours vs 37.08 mm with hours=6. **Fix:** pass `hours` (6 h per quarter-day tick) in `agronomy-field-weather.ts:266`, or move to a single daily call with `hours:24`; record comparability impact.

## F-2 (Medium) — Texture properties exposed without an evidence/status flag [S]
`observe-views.ts:1890-1906` publishes capacities and rates with no `evidenceStatus`, while `get_corn_mrtn_n_rate_band` does attach `evidenceStatus:'provisional'` (`tools/registry/observe.ts:820`). **Fix:** attach `evidenceStatus:'provisional'` to texture-derived fields in `FieldObservation` and `get_field_status`.

## F-3 (Medium) — Texture's main settlement effect is the class ceiling, not physics [S]
With F-1 unresolved, hydraulic conductivity/infiltration do not set live soil water; the graded class multiplier reaches yield via `crop-completion.ts:1742` and `soil-grading.ts:437`. **Fix:** after F-1, publish a texture-only (class held constant) counterfactual.

## F-4 (Medium) — Counterfactual is a generic soil proxy; no profitable year [S,A]
`lensCounterfactuals.soil-texture-water-physics-farmer` (scripted-year-baseline.json, seed 3, delta 142479, pass true) is `soilLens(..., FERTILE, DEPLETED, ['loam','compacted-clay'])` (`lifecycle-drivers-environmental.ts:723-729`), identical in hash/delta to six other lenses; all reference seeds are unprofitable. **Fix:** sand-vs-clay driver at constant class, profitable seed.

## Resolved (previously reported, no longer reproduces)
- **Old M-2 — `waterStress` is advisory, not the settlement channel:** RESOLVED as a documentation/implementation mismatch. `lat.md/crops.md#Yield and harvest` now explicitly labels `waterStressFactor` advisory with no production caller; live stress is `etDeficitYieldFactor` (`yield.ts:293`), and the observation field is `legacyWaterQuality` (`agronomy.ts:1435`).
- **Old L-1 — no profitability proof at all:** RESOLVED at artifact level (counterfactual published); weakness retained as F-4.

## Verified working (not findings)
Texture seeds real field capacity/wilting point (`soil.ts:189-215,263-270`); conductivity/infiltration are computed and exposed (`soil.ts:273-297`, `observe-views.ts:1890-1906`); water holding drives live ET-deficit stress (`yield.ts:293`, `agronomy.ts:161`); trafficability gates work (`soil.ts:462,630`); texture influences ponding (`agronomy-field-weather.ts:326-330`).
