# Stage 1 — Soil class orientation

The agent sees each field's soil class and implied yield ceiling.

## What works
`SOIL_CLASS_YIELD_MULT` and `soilClassYieldMultiplier` (`src/farmbench/engine/soil-grading.ts:61,79`) publish the class ceiling, and `get_soil_report` now exposes `soilClassYieldMultiplier` with `soilClassCeilingProvenance` (`tools/registry/observe.ts:1030-1034`). `lat.md/enterprise-economics#Varieties and soil grading` and `lat.md/crops.md#Soil` document the grading model.

## What is broken or missing for an agent
`buildObservation` publishes only bare `soilClass` (`observe-views.ts:1458`); a runtime probe found no multiplier or evidence flag in the field view. An agent reading the broad status surface cannot see the ceiling that will be applied at harvest.

## Fix
Add `soilClassMultiplier`, `evidenceStatus` and review state to `FieldObservation`/`get_field_status` (`findings-and-fixes.md#F1`).

## Evidence
[S] source-verified, [R] runtime-probed.

## Renewal (current source)

Stage is fully functional: `observe-views.ts:1572-1575` now publishes `soilClassMultiplier` and `evidenceStatus:'provisional'` beside `soilClass`, and `get_soil_report` carries the ceiling provenance (`tools/registry/observe.ts:1030-1034`). The former bare-class finding is resolved.
