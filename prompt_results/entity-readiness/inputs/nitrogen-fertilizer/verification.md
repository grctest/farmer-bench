# Verification: `fertilizer-n`

## Fixed evidence setup

- Seed: **42**; ruleset: **current (`realism_v1`)**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog identity and price authority: `src/farmbench/catalog/data/products/fertilizer.json:5-16`; `src/farmbench/engine/fertilizer.ts:6-21`; `src/farmbench/engine/input-market.ts:661, 751-831`.
- Purchase → delivery → inventory: `src/farmbench/engine/input-market.ts:595-932, 1048-1133`.
- Application and settlement: `src/farmbench/tools/registry-work-orders.ts:1190-1674`; `src/farmbench/engine/crop-operations.ts:479-617, 804-849`; `src/farmbench/engine/crop-completion.ts:1703-1705`.
- Retention and timing: `src/farmbench/engine/fertilizer.ts:31-47`; `src/farmbench/engine/nutrient-timing.ts:35-53, 90-126, 244-331, 406-490`.
- Uptake and removal: `src/farmbench/engine/crop-nutrients.ts:192-413`; `src/farmbench/engine/nutrient-demand.ts:296-398`.
- Runoff/leaching/denitrification: `src/farmbench/engine/soil.ts:492-515, 590-621, 683-788`.
- Observation/NAV/invariants: `src/farmbench/engine/observe-views.ts:2429-2433, 2829-2833`; `src/farmbench/engine/observe-alerts.ts:1183-1192`; `src/farmbench/engine/scoring.ts:69-116`; `src/farmbench/engine/state/invariants.ts:869-967`.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Full provider-schema key coverage for `fertilise_field` (the generated fallback table was not enumerated key by key).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability and second-season replay over 365 days (no run).

## Queries used

File reads by path; content searches for `fertilizerNutrientApplication`, `isFertilizerProductId`, `nitrogenRetentionForApplication`, `applyNutrients`, `applyNutrientFlux`, `fertilizerMaxRateLbPerAcre`, `isFertilizerProductExpired`, `fertilizerLotExpiryDay`, `splitNitrogenEfficacy`, `ureaIncorporationEfficacy`, `wetSpringRetention`, `spreaderUniformityOutcome`, `burnFactorsForSoil`, `nitrateLeachingKgHa`, `nutrientSufficiency`, `input_delivery`.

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
