# Findings and fixes — soil-texture water physics farmer (re-run against current source)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact.

## Current findings

### F1 — High [S][R] Production soil update bypasses texture-limited infiltration
`soil.ts#updateSoilWithFlux:501-508` applies `infiltrationCapacityMm(texture, OM) × hours` only when `update.hours` is supplied; otherwise infiltration is capped at a flat 50 mm. The sole production caller `agronomy-field-weather.ts#settleFieldWeatherAndSoil:266-272` passes no `hours`. Runtime probe: clay capacity 6.18 mm/h; 100 mm rain gave 50.0 mm infiltration with no `hours` versus 37.08 mm with `hours=6`. **Fix:** pass `hours` (6 h per quarter-day tick) at `agronomy-field-weather.ts:266`, or move to a single daily call with `hours:24`; record the comparability impact.

### F2 — Medium [S][R] Texture properties exposed without an evidence/status flag
`observe-views.ts:1621-1637` publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMmPerHour` with no `evidenceStatus`, while `get_corn_mrtn_n_rate_band` attaches `evidenceStatus:'provisional'`. A runtime probe confirmed the bare keys. **Fix:** attach `evidenceStatus:'provisional'` to texture-derived observation fields and `get_field_status`.

### F3 — Medium [S] Texture's main settlement effect is the class ceiling, not physics
While F1 is unresolved, hydraulic conductivity/infiltration do not set live soil water; the graded class multiplier reaches yield through `crop-completion.ts` and `soil-grading.ts#soilClassYieldMultiplier:79`. **Fix:** after F1, publish a texture-only (class held constant) counterfactual.

### F4 — Medium [S][A] Counterfactual is a generic soil proxy; no profitable year
`lensCounterfactuals.soil-texture-water-physics-farmer` (`scripted-year-baseline.json:458-465`, seed 3, delta 142,479, pass true) is `soilLens(..., FERTILE, DEPLETED, ['loam','compacted-clay'])` (`lifecycle-drivers-environmental.ts:726-732`), identical in hash/delta to five other lenses; all three reference seeds are unprofitable (`:21,:31,:41`). **Fix:** sand-versus-clay driver at constant class plus a profitable seed.

## Now fixed since the previous audit

- **Former M-2 — `waterStress` was advisory but documented as live:** RESOLVED. `lat.md/crops.md#Yield and harvest` explicitly labels `waterStressFactor` advisory with no production caller; live stress is `etDeficitYieldFactor` (`yield.ts`), and the observation field is named accordingly. [S]
- **Former proof gap:** a lens counterfactual is published; its weakness is retained as F4. [A]

## Verified working (not findings)

Texture seeds real field capacity/wilting point (`soil.ts:189-215,263-270`); conductivity and infiltration are computed and exposed (`soil.ts:273-297`, `observe-views.ts:1621-1637`); water holding drives live ET-deficit stress (`yield.ts`); trafficability gates work (`soil.ts:462-472,631`); texture influences ponding (`agronomy-field-weather.ts:318-331`). No provider invoked; no source, config or artifact modified.
