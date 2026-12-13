# Stage 1 - Soil class orientation

Goal: the agent sees each field's soil class and the yield ceiling it implies.

Status: **works.**

## What works

- `get_field_status` publishes `soilClass` per field
  (`src/farmbench/tools/registry/observability.ts:602`).
- The farm observation publishes `soilClass`, `soilClassMultiplier` and
  `evidenceStatus: 'provisional'` together, so class and its priced ceiling are visible with a
  confidence label (`src/farmbench/engine/observe-views.ts:2864`-`2866`).
- `get_soil_report` publishes `soilClass`, `soilClassYieldMultiplier`,
  `soilClassCeilingProvenance` (`home`, `evidenceStatus`, `review`) and lime staleness
  (`observability.ts:1085`-`1102`), which is the class-ceiling provenance the prompt notes
  call resolved.
- The class table is catalog-backed with a provisional fallback: `SOIL_CLASS_YIELD_MULT`
  loads from `catalog/data/realism/grading.json`; the fallback is A+ 1.0, A 0.97, B+ 0.92,
  B 0.85, C 0.72, neutral 1 for unknown (`src/farmbench/engine/soil-grading.ts:65`,
  `lat.md/enterprise-economics.md#Varieties and soil grading`).

## What is broken or missing

- An unknown or misspelled class silently returns 1 (`soil-grading.ts:83`-`88`), i.e. no
  ceiling at all. Parcel classes are a closed set, but a field seam with a bad string would
  erase the cap with no warning. See SOC-04.
- The observation does not publish the lime staleness drag (only `limeStatus`), even though the
  harvest settlement applies it - see stage 5 / SOC-02.

## Fix

Make `soilClassYieldMultiplier` fail closed (or emit a fallback warning) for an unrecognised
non-empty class instead of returning 1. Publish `limeStaleStatus` beside `limeStatus` in
`projectFieldBlocks`.

Positive regression: a corrupt class cannot lift the ceiling and an agent sees lime drag.

Negative regression: known classes and the neutral `undefined` case keep their current values.
