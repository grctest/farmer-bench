# Stage 1 — Orientation

Can the agent see pH, soil class and lime history per field?

## Intended behavior

`lat.md/crops.md#Crops and soil#Soil`, `lat.md/enterprise-economics.md#Varieties and soil grading` describe pH, class and lime staleness as decision inputs.

## What works now (source-verified)

- `get_soil_status`/`get_soil_report` project class, multiplier, lime status/spreader/staleness and coarse pH (`src/farmbench/tools/registry/observe.ts:946-977`).
- Observation fields now include soil class and lime status (`src/farmbench/engine/observe-views.ts:1173,1215-1217`).
- **LIME-1 FIXED (partial):** `createSoil` seeds acidic pH 5.7-5.9 (`src/farmbench/engine/soil.ts:179-184`), reachable via land purchase/lease.

## What is broken or missing now

- **LIME-6 residual:** no `ph` in the main observation slice; canonical opening remains pH 6.5 (`src/farmbench/engine/scenario.ts:45-55`).

## Exact fixes

1. Add `ph` and staleness to the observation projection; offer an acidic opening.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
