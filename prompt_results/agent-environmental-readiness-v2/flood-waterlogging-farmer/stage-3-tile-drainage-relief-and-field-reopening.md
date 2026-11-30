# Stage 3 — Tile drainage relief and field reopening

Drainage must remove water and reopen fields for work.

## What works
`tileDrainageForSoilWater` supplies the per-tick depth (`agronomy-field-weather.ts:257-265`), `updateSoilWithFlux` applies it as the sole writer of drainage to soil water (`:266-272`), `drainedWaterloggingFactor` improves yield conditions (`tile-drainage.ts:286`), and `tileReopensField` (`:380`) with `drainageTrafficabilityGain` reopens drained fields sooner. A once-per-night `DRAINAGE_NIGHT` notice reports the applied depth (`agronomy-field-weather.ts:276-295`).

## What is broken or missing for an agent
The drainage depth is a per-day quantity applied four times a day without an `hours` argument, and storm blowout probability is rolled independently of the calibrated major-flood severity band (`findings-and-fixes.md#F2,F3`).

## Fix
Pass `hours` into `updateSoilWithFlux` and use `extremeSeverityMidpoint('major_flood','zeroTrafficabilityDays')` for flood-driven trafficability.

## Evidence
[S] source-verified. Design basis: `lat.md/land-water#Drainage`, `lat.md/weather.md#Per-field weather and soil settlement`.

## Renewal (current source)

Stage is fully functional: `agronomy-field-weather.ts:295-299` passes `hours: 6`, `updateSoilWithFlux` applies drainage, and `tileReopensField`/`drainageTrafficabilityGain` (`tile-drainage.ts`) reopen fields. The former hours gap is resolved.
