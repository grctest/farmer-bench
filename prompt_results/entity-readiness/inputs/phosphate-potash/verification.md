# Verification: `fertilizer-p2o5` / `fertilizer-k2o`

## Fixed evidence setup

- Seed: **42**; ruleset: **current (`realism_v1`)**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog identity and price authority: `src/farmbench/catalog/data/products/fertilizer.json:18-41`; `src/farmbench/engine/fertilizer.ts:6-21, 50-85`; `src/farmbench/engine/input-market.ts:661, 751-831`.
- Purchase → delivery → inventory: `src/farmbench/engine/input-market.ts:595-932, 1048-1133`.
- Application: `src/farmbench/tools/registry-work-orders.ts:1190-1674`; `src/farmbench/engine/crop-operations.ts:531-582, 668-677, 804-849`.
- Conversions and runoff: `src/farmbench/engine/soil.ts:829-837, 1355-1456, 1392-1397`; settlement caller `src/farmbench/engine/agronomy-field-weather.ts:145-160, 350-383`.
- Uptake and removal: `src/farmbench/engine/crop-nutrients.ts:192-413`; `src/farmbench/engine/nutrient-demand.ts:296-302, 505-516`.
- Observation/NAV/invariants: `src/farmbench/engine/observe-views.ts:2829-2833, 2997-3006`; `src/farmbench/tools/registry/observability.ts:2538-2555`; `src/farmbench/engine/observe-alerts.ts:1183-1192`; `src/farmbench/engine/scoring.ts:69-116`; `src/farmbench/engine/state/invariants.ts:940-967`.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability and second-season replay (no run).
- Full provider-schema key coverage for `fertilise_field` (the generated fallback table was not enumerated key by key).

## Queries used

File reads by path; content searches for `fertilizerNutrientApplication`, `p2o5KgHaToElementalPKgHa`, `k2oKgHaToElementalKKgHa`, `phosphorusPotassiumRunoffKgHa`, `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA`, `runoffForField`, `managedField`, `burnFactorsForSoil`, `PK_BURN_MIN_SOIL_KGHA`, `updatePhosphorusStratification`, `applyErosionSoilDebit`, `nutrientSufficiency`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to name prior caveats (F-I1, F-I2, F-I4, F-I5) that were re-checked against today's source |

## Environment notes

- `lat check` was not run: the batch rules forbid the full check chain and `lat.md/` must not be edited.
- No Input/output error was encountered on any path read for this prompt.
