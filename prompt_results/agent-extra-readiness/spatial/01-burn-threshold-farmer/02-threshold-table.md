# Stage 2 — Threshold table

Question: do the N, P/K and spray rows of `spatialNutrientSprayThresholdTable` match the legacy whole-field burn triggers?

## What works

- **source-verified** `spatialNutrientSprayThresholdTable` (spatial-nutrients-spray-health.ts:110-160)
  lists the N trigger (`soilN/totalN > N_BURN_RATIO_TRIGGER`), N curve floor/slope, P/K trigger
  with the absolute soil floor, P/K curve, Liebig quality, spray over-rate trigger, spray damage
  curve and deposit chain, each with its `legacySource` and `scope`.
- **source-verified** the "legacy" scalar path is no longer a parallel implementation: `crop-nutrients.ts:284` calls the same `burnFactorsForSoil`, so the table describes the one shared authority, not an unpublished duplicate.
- **source-verified** the table has a live consumer: the dashboard observation imports it
  (`_elysia/app/src/sessions/observation.ts:53,4279`), and it is tested
  (`tests/unit/engine/spatial-nutrients-spray-health.test.ts:86`).

## Gaps

- The table is documentation: the *values* come from the constants, and a mismatch between the table's prose and the code would not fail any test (the test only checks row presence, not the rendered strings against the constants).
- `N_BURN_RATIO_TRIGGER` is referenced in the table, but the legacy trigger value described in older docs (10x/2000 kg/ha for P/K) is gone; the doc explains the recalibration, so this is historical, not a bug.

## Fix

- Generate each row's `value` string from the constants (template literals) and assert the table rows in a test, so prose and code cannot drift.
