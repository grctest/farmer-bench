# Stage 5 — Fieldwork and stress effects

Rain-driven trafficability and crop water stress must change daily decisions.

## What works
`isTrafficable` and `soilTrafficabilityReason` gate field work on frozen or saturated ground (`src/farmbench/engine/soil.ts:462-472,631-633`), and `lat.md/weather.md#Work windows` documents the two gates plus the `WORK_WINDOW_CLOSED` tool result. Live yield stress is the ET-deficit path `etDeficitYieldFactor` with `WATER_STRESS_KY` (`src/farmbench/engine/yield.ts`, `lat.md/crops.md#Yield and harvest`); `waterStressFactor` is explicitly advisory with no production caller. Quarter-day soil updates apply rain and ET (`agronomy-field-weather.ts:252-272`).

## What is broken or missing for an agent
The quarter-day call omits `hours`, so texture-limited infiltration falls back to a flat 50 mm cap (shared with the soil-texture lens); this distorts how a heavy rain band converts to runoff versus stored water. See `findings-and-fixes.md#F1` of the soil-texture folder for the measured divergence.

## Fix
Pass a `hours` value to `updateSoilWithFlux` or consolidate to a single daily call, recording the comparability impact.

## Evidence
[S] source-verified; design basis `lat.md/land-water#Drainage`, `lat.md/crops.md#Yield and harvest`.

## Renewal (current source)

Stage is functional: `isTrafficable`/`soilTrafficabilityReason` (`soil.ts`) still gate fieldwork, `etDeficitYieldFactor` with `WATER_STRESS_KY` (`yield.ts`) is the live water-stress channel, and `agronomy-field-weather.ts:295-299` now passes `hours: 6` into `updateSoilWithFlux`, closing the former flat-cap infiltration concern for this lens.
