# Stage 1 - Drainage and trafficability orientation

Question: does the agent see tile capacity, pond depth and field access?

## Design intent

`lat.md/land-water.md` "Drainage": tile drainage changes waterlogging, trafficability and blowout risk, and the infrastructure inventory gates field access. `lat.md/weather.md` "Work windows": `assessWorkWindow` combines smoke, lightning and field trafficability.

## What works

- Field drainage state (`tileInstalled`, design coefficient, outlet state) is persisted and read by `effectiveDrainageCoefficientMmPerDay` (`src/farmbench/engine/tile-drainage.ts`).
- Pond depth is computed and surfaced: `pondDepthMmForField` (`tile-drainage.ts:275`) feeds the drainage record in `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:376`).
- Trafficability is published: `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464`) returns `frozen`, `saturated` or `trafficable`, and `isTrafficable` (`soil.ts:677`) is the boolean.
- `manage_work_windows` reports the consolidated work-window status, and `manage_water_ops` exposes drainage outlet block/unblock and status.
- Infrastructure failures name the failed asset and repair tool via `infrastructureFieldGate`.

## What is broken or missing for an AI agent

- Trafficability ignores pond depth. `soilTrafficabilityReason` checks only temperature and water-filled pore space / plant-available water; a field with standing pond water but a WFPS below the threshold still reads trafficable.
- Tile capacity is reported as a coefficient, not as "mm/day removed" or "days to reopen", so an agent must invert the model to decide whether a tile is worth installing.
- Pond depth is in the drainage record but not in the default field observation row an agent reads first. [Enhancement pass: PARTIALLY STALE - the field detail view now publishes `pondDepthMm` and `pondedMm` from the persisted drainage record (`src/farmbench/engine/observe-views.ts:2128-2138`); the compact field-block row still omits it (`:1939-1942`).]

## How to fix

- Include `pondDepthMm` in the trafficability reason (block when standing water exceeds a published threshold).
- Publish a derived "expected reopen days" from `tileReopensField` in `get_field_status`.
- Add pond depth and drainage outlet state to `buildObservation`.
