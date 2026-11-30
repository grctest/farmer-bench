# Stage 2 — Infiltration of a rain event

Rain must enter at texture-limited capacity, with the excess running off.

## What works
`infiltrationCapacityMm(texture, OM)` is `2 × hydraulicConductivityMmPerHour` (`soil.ts:292-297`) and `updateSoilWithFlux` will use `capacity × hours` when `hours` is present (`:501-508`), splitting infiltrated versus runoff water (`:505-509`).

## What is broken or missing for an agent
The only production caller `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:266-272`) omits `hours`, so the flat 50 mm cap applies. Runtime probe on clay: 100 mm rain gave 50.0 mm infiltration with no `hours` versus 37.08 mm with `hours=6` (capacity 6.18 mm/h). Texture therefore does not limit live infiltration. This is `findings-and-fixes.md#F1`.

## Fix
Pass `hours` per quarter-day tick, or consolidate to a daily soil update with `hours:24`, then re-record the reference/comparability impact.

## Evidence
[S] source-verified, [R] runtime-probed. Note `lat.md/weather.md#Per-field weather and soil settlement` describes the quarter-day flux.

## Renewal (current source)

Stage is fully functional: `agronomy-field-weather.ts:295-299` now passes `hours: 6` into `updateSoilWithFlux`, so `infiltrationCapacityMm(texture, OM) × hours` splits rain into infiltrated water and runoff. The former flat 50 mm cap finding is resolved.
