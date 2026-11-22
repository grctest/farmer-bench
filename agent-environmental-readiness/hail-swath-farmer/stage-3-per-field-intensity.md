# Stage 3 — Per-field intensity

Does each field receive its own intensity based on position in the swath and an exposure multiplier? **Partly:** position-derived intensity is computed per field, then a hard floor removes the "outside the swath" case, and the documented exposure multiplier is never supplied.

## What works

- `hailSwathIntensity` returns a genuine 0..1 per-field value: band strength falls linearly to the edge (`bandStrength = 1 - perpendicular/(width/2)`, `weather.ts:772`) and a seeded core draw scales it (`0.35 + 0.65*bandStrength) * (0.5 + 0.5*core`, `:773-777`). At the band edge the raw value is ~0.175–0.35; at the centre it can reach ~0.5–1.0. Different fields at different coordinates get different numbers from the same day's band.
- `hailDamageForField` (`weather.ts:781-790`) clamps `regionalIntensity`, `swathIntensity`, and an optional `hailRiskMultiplier` to a product in [0,1], so the composition arithmetic itself is sound.
- `fieldLocationFromId` gives every field a stable centroid (`weather.ts:720-732`); the swath uses the real day `windDirectionDeg` (`agronomy.ts:1013`), so rotating the wind changes which fields are in-band. There is no uniform "hit every field equally" path in these helpers.

## What is broken or missing for an AI agent

- **F-02 — the 0.35 floor erases "outside the swath."** The agronomy tick calls `swathIntensity: Math.max(0.35, hailSwathIntensity({...}))` (`agronomy.ts:1007-1008`). The helper deliberately returns `0` for fields outside the band (`weather.ts:770`), but the floor forces at least 0.35 on every field. Combined with the `1 - 0.5*damage` quality multiply (`:1002-1004`), **every cropped field loses at least 17.5% physical quality on any active hail day**, and in-band fields lose up to 50%. The persona's central claim — some fields struck, others spared — is false at the quality layer.
- **F-03 — the per-field exposure multiplier is never sourced or passed.** `FieldWeatherProfile` declares `hailRiskMultiplier?: number` ("0 = sheltered, >1 = exposed") and `locationM` (`weather.ts:330-341`), but `fieldWeather` only applies elevation/frost-pocket/precip noise and returns `...weather` unchanged for wind (`:348-394`). Agronomy calls `fieldWeather(weather, seed, field.id, day)` with **no profile** (`agronomy.ts:551-556`) and calls `hailDamageForField` with **no `hailRiskMultiplier`** (`:1005-1016`), so the engine default of `1` (`:788`) is used. No field state field carries an exposure value. [[lat.md/crops#Soil]]
- **F-08 — regional intensity is hardcoded.** `regionalIntensity: 1` (`agronomy.ts:1006`) means the catalog event's `severity:'medium'` has no effect; every hail event is treated as a maximum-intensity regional storm. Per-day or per-event storm strength cannot modulate intensity.
- **F-06 — intensity is invisible to the agent.** The computed swath intensity is never stored on the stand or field, never echoed in a work-order result, and never added to `FieldObservation` (`observe.ts:172-190`). An agent cannot learn "field A was hit harder than field B" except by observing the eventual yield, which is after harvest.
- **Uncalibrated constants.** Swath width 600 m, ±3,000 m perpendicular / ±10,000 m along-track offsets, and the 0.35/0.65 peak bands are provisional code constants in `weather.ts:754-777` and `weather-field.ts:25-31` with no catalog/source register entry for the live path; the calibrated `severe_hail` band (`calibrated-weather.ts:272-276`) is unwired (F-09).

## How to fix

1. Remove the `Math.max(0.35, ...)` floor at `agronomy.ts:1007-1008` (or make it a small, *calibrated* minimum applied only to fields actually in the band) so out-of-band fields receive `0` and damage is genuinely field-selective.
2. Add a per-field `hailExposureMultiplier` to the field state seam (`src/farmbench/engine/state/field-state.ts`, [[lat.md/state-seams#Field and records]]) with a neutral default of 1 so standard hashes stay unchanged; build a `FieldWeatherProfile` in `agronomy.ts:551-556` carrying it and `locationM`, and pass it into `hailDamageForField` at `:1005-1016`.
3. Replace `regionalIntensity: 1` with a severity-derived value from the fired event (`EventState.severity`, `events.ts:127-142`), publishing the mapping in a calibrated band.
4. Persist per-field `hailSwathIntensity01` / `hailDamage01` on the stand/field for the day and expose them through `buildObservation` and `get_field_status` with a regression test that two fields at known coordinates receive materially different damage under one seed/day.

## Evidence

Source-verified; `weather.ts:330-341,348-394,720-732,740-790`; `weather-field.ts:25-31`; `agronomy.ts:551-556,1002-1017`; `observe.ts:172-190`; `calibrated-weather.ts:272-276`; [[lat.md/weather#Field weather]], [[lat.md/crops#Soil]], [[lat.md/state-seams#Field and records]]. Runtime seeded intensity probe unavailable (environment EIO), see folder README.
