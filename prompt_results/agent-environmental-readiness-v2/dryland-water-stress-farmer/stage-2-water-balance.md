# Stage 2 — Water balance

## What the agent needs

Each day must update soil water with infiltration, ET and drainage rather than holding moisture constant.

## What works

- `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:491-532`) applies infiltration, gravity/tile drainage and ET (`et = min(waterAfterDrain − wiltingPoint, et0Mm)`), with bounded WFPS retention. [source-verified]
- `agronomy-field-weather.ts:266-272` steps soil water through the same flux each day; tile drainage reaches soil water with a one-night notice. [source-verified]
- Docs: `lat.md/land-water.md#Land, leases, and water#Drainage`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- **W-05 (Medium):** `soil.ts:501-508` uses texture capacity × `hours` only when `hours` is supplied, otherwise a flat 50 mm cap; `agronomy-field-weather.ts:266-272` omits `hours`, so live infiltration never uses texture capacity. [source-verified]

## How to fix

Pass `hours: 0.25` (or the phase fraction) from the settlement caller so `infiltrationCapacityMm(texture, OM) × hours` governs live infiltration; add a sand-vs-clay band test.

## Renewal (current source)

Stage is fully functional: `agronomy-field-weather.ts:295-299` passes `hours: 6` into `updateSoilWithFlux`, so `infiltrationCapacityMm(texture, OM) × hours` governs live infiltration, ET and drainage. Former W-05 is resolved.
