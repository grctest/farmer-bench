# Stage 1 - Soil class orientation

Question: does the agent see each field's soil class and its implied yield ceiling?

## Design intent

`lat.md/enterprise-economics.md` "Varieties and soil grading": `SOIL_CLASS_YIELD_MULT` pins the class table (A+ 1.0, A 0.97, B+ 0.92, B 0.85, C 0.72, neutral 1) loaded from `catalog/data/realism/grading.json`, and `soilClassYieldMultiplier` maps a class to its ceiling.

## What works

- `SOIL_CLASS_YIELD_MULT` (`src/farmbench/engine/soil-grading.ts:65`) is built from catalog rules with a provisional fallback.
- `soilClassYieldMultiplier` (`soil-grading.ts:83`) returns the ceiling and is neutral for unknown classes.
- `soilClassYieldTableProvenance` (`soil-grading.ts:69`) publishes the catalog home and evidence status.
- `get_soil_report` (`src/farmbench/tools/registry/observe.ts:902`) and `get_field_status` (`src/farmbench/tools/registry/observability.ts:460`) expose the class, and the default observation publishes the multiplier (`src/farmbench/engine/observe-views.ts:2064`).
- `slopePctForField` (`src/farmbench/engine/soil.ts:1359`) derives slope from the class prefix, so class also drives runoff.

## What is broken or missing for an AI agent

- `buildObservation` publishes `soilClass` and `soilClassMultiplier` (`src/farmbench/engine/observe-views.ts:2063-2065`) plus the slope-derived runoff P/K (`:2188-2207`); only a raw `slopePct` field is absent from the compact observation.
- The class ceiling is a hard cap that liming cannot lift (by design), but the observation does not say so, so an agent may waste lime trying.

## How to fix

- Add `soilClassMultiplier`, `slopePct` and a "ceiling is not liftable by lime" note to the compact field observation.
