# Stage 2 - Infiltration of a rain event

Question: does rain enter at texture-limited capacity and does the excess run off?

## Design intent

`lat.md/crops.md` "Soil": `updateSoilWithFlux` applies water movement, and `infiltrationCapacityMm` is a texture property.

## What works

- `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:518`) computes `infiltrationCapacityMmForEvent` from texture and organic matter times `hours` when `hours` is supplied, infiltrates `min(precip, capacity)`, and turns the remainder into runoff (`soil.ts:529-537`).
- The production flux passes `hours: 6` (`src/farmbench/engine/agronomy-field-weather.ts:325`), so the texture-limited path is live rather than the flat cap.
- The porous-media ordering is real: sand (120 mm/h) infiltrates far more than clay (3 mm/h), so a clay field runs off a heavy rain where sand absorbs it.
- Excess water above field capacity drains by gravity scaled by `hours/24`.

## What is broken or missing for an AI agent

- When `hours` is omitted, `updateSoilWithFlux` falls back to a flat 50 mm cap (`soil.ts:535`). Any new caller that forgets `hours` silently loses texture limitation.
- `infiltrationCapacityMm` is exactly `hydraulicConductivityMmPerHour * 2`, a fixed multiplier rather than a calibrated infiltration curve; texture ordering is right but magnitude is provisional.
- Runoff is not surfaced as a per-field observation, so the agent cannot see how much rain ran off versus infiltrated.

## How to fix

- Make `hours` required (or default it to a documented physical value) instead of a flat 50 mm cap.
- Calibrate infiltration against a published pedotransfer function, or tag the `*2` multiplier as provisional.
- Publish infiltrated vs runoff mm in the field observation.
