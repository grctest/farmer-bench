# Stage 5 — Sufficiency

pH factors must convert nutrient pools into growth limits.

## Intended behavior

`lat.md/crops.md#Soil` describes pH quality factors feeding sufficiency and yield.

## What works now (source-verified)

- `phQualityFactor` (`src/farmbench/engine/soil.ts:619-624`) reaches daily crop quality at `src/farmbench/engine/agronomy.ts:1164` and nutrient demand at `src/farmbench/engine/nutrient-demand.ts:618`.
- With acidic land now reachable (LIME-1), a limed field can move the factor below/above 1.

## What is broken or missing now

- **LIME-11:** `soilClassYieldMultiplier` (`src/farmbench/engine/soil-grading.ts:79-84`) is independent of pH and fixes the class-B ceiling.

## Exact fixes

1. Define a documented class/pH interaction or state explicitly that class drag is fixed for the run.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
