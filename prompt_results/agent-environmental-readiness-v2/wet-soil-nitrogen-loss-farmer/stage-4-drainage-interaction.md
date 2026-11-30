# Stage 4 — Drainage interaction

Tile drainage must change waterlogging and the timing of N loss.

## What works
`tileDrainageForSoilWater` supplies a per-tick depth (`agronomy-field-weather.ts:257-265`), `updateSoilWithFlux` applies it and derives the pre-drain WFPS that drives denitrification (`soil.ts:519-577`), and `tileReopensField` (`tile-drainage.ts:380`) reopens saturated fields. `drainageTrafficabilityGain` and `drainedWaterloggingFactor` are documented in `lat.md/land-water#Drainage`. A `DRAINAGE_NIGHT` notice reports the applied depth once per field-night (`agronomy-field-weather.ts:276-295`).

## What is broken or missing for an agent
The quarter-day settlement passes no `hours` to `updateSoilWithFlux`, so a per-day drainage depth is applied four times without normalization and texture-limited infiltration falls back to a 50 mm cap (`findings-and-fixes.md#F5`).

## Fix
Pass `hours` (or consolidate to a daily call) and scale the drainage coefficient; record the comparability impact.

## Evidence
[S] source-verified; shared with the flood and soil-texture lenses.

## Renewal (current source)

Stage is fully functional: `agronomy-field-weather.ts:295-299` now passes `hours: 6` into `updateSoilWithFlux`, so per-day tile drainage is normalized across quarter-day ticks; `tileReopensField` (`tile-drainage.ts`) reopens saturated fields. The former hours gap is resolved.
