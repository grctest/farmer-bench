# Stage 2 — Infiltration of a rain event

Rain must enter at texture-limited capacity with the excess running off.

**Design intent:** `lat.md/crops.md#Soil` advertises texture-limited infiltration; `lat.md/weather.md#Per-field weather and soil settlement` says weather reaches soil at quarter-day scale.

**What works (source-verified):** `infiltrationCapacityMm(texture, OM)` (`soil.ts:273-297`) is computed and used for pond-depth derivation (`agronomy-field-weather.ts:326-330`). `updateSoilWithFlux` (`soil.ts:495-509`) computes `infiltrationCapacityMmForEvent = infiltrationCapacityMm × hours` when `hours` is supplied.

**What is broken (source-verified + runtime-probed, High):** the sole production caller `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:266-272`) passes **no** `hours`, so `soil.ts:501-508` falls back to a flat 50 mm cap for every texture. Runtime probe on clay: `infiltrationCapacityMm('clay',3) = 6.18 mm/h`; `updateSoilWithFlux(..., {precipMm:100})` infiltrated 50.0 mm / runoff 50.0 mm, while `{precipMm:100, hours:6}` infiltrated 37.08 mm / runoff 62.92 mm. The advertised texture-limited infiltration does not affect the live soil water pool (F-1).

**Fix:** pass `hours` derived from `AGRONOMY_TICKS_PER_DAY` (4 ticks/day → 6 h/tick) in `agronomy-field-weather.ts:266`, or move to one daily call with `hours:24`; record the comparability impact per `README.md`.

**Verdict:** texture infiltration is computed but bypassed at settlement — the lens's central mechanic.
