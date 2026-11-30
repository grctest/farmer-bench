# Stage 2 — Rainfall ponding

Prolonged rain must pond fields and block work orders.

## What works
`updateSoilWithFlux` computes `waterFlux.pondedMm` from runoff and drainage (`src/farmbench/engine/soil.ts:549-558`), and `settleFieldWeatherAndSoil` returns it as `pondDepthMm` for undrained fields and via `pondDepthMmForField` for tiled ones (`agronomy-field-weather.ts:318-334`). `agronomy.ts:1341-1349` fails a young stand when `pondDepthMm >= DROWN_POND_MM` or WFPS crosses the drown threshold. `isTrafficable` blocks field work on saturated ground (`soil.ts:631`).

## What is broken or missing for an agent
Pond depth is not persisted on undrained fields, so the observation cannot show the ponding that already drowned the stand. The calibrated 10–15-year major-flood band (`calibrated-weather.ts:295-304`) is not used here; live severity comes from `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`).

## Fix
Persist `waterFlux.pondedMm` every night and drive duration from the calibrated band (`findings-and-fixes.md#F1,F2`).

## Evidence
[S] source-verified. No provider invoked.

## Renewal (current source)

Stage is functional: `updateSoilWithFlux` computes `pondedMm`, settlement drowns young stands at `DROWN_POND_MM` (`agronomy.ts:1341-1349`), and `majorFloodDurationTicks` (`calibrated-weather.ts:428`) is now used by `armCatalogEvent` (`events.ts:228`) so the calibrated flood band drives armed event duration.
