# Stage 1 — Drainage and trafficability orientation

The agent sees tile capacity, pond depth and field access before committing work.

## What works
Observation publishes `pondDepthMm`, `trafficabilityReason`, `tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` and `outletBlocked` (`src/farmbench/engine/observe-views.ts:1518-1609`). `get_drainage_status` and `install_tile` are registered tools. `lat.md/land-water#Drainage` documents the drainage model and `lat.md/weather.md#Work windows` the trafficability gates.

## What is broken or missing for an agent
`pondDepthMm` for undrained fields is still a WFPS proxy (`:1522-1527`) even though settlement now computes `waterFlux.pondedMm` (`agronomy-field-weather.ts:318-320`); `get_drainage_status` always uses the proxy.

## Fix
Persist the ponded flux on every field and read it in both paths (`findings-and-fixes.md#F1`).

## Evidence
[S] source-verified; design basis `lat.md/land-water#Drainage`.

## Renewal (current source)

Stage is mostly functional: tiled fields read persisted pond depth (`observe-views.ts:1522`) and settlement computes `waterFlux.pondedMm` (`agronomy-field-weather.ts:318-320`). Undrained fields still fall back to the WFPS proxy (F1).
