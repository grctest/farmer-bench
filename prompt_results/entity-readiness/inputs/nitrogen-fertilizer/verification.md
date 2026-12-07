# Verification: `fertilizer-n`

## Fixed evidence setup

- Seed: **42**; ruleset: **current**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog identity and price authority: fertilizer.json:5-16; fertilizer.ts:6-21; input-market.ts:661, 756-812.
- Purchase → inventory: input-market.ts:595-932, 1048-1133.
- Application: registry-work-orders.ts:1190-1674; crop-operations.ts:448-565; soil.ts:683-692, 747-788.
- Retention and timing: fertilizer.ts:31-47; nutrient-timing.ts:244-331, 418-463.
- Uptake and removal: crop-nutrients.ts:192, 264; nutrient-demand.ts:296-302.
- Runoff/leaching: soil.ts:492-515, 605.
- Observation/NAV/invariants: observe-views.ts:2197, 2275; scoring.ts:70-116; state/invariants.ts:3.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Full provider schema key coverage for `fertilise_field` (generated fallback data was not enumerated).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability over 365 days (no run).

## Queries used

File reads by path; content searches for `fertilizerNutrientApplication`, `applyNutrients`, `nitrogenRetentionForApplication`, `fertilizerMaxRateLbPerAcre`, `isFertilizerProductExpired`, `fertilizerLotExpiryDay`, `splitNitrogenEfficacy`, `ureaIncorporationEfficacy`, `nitrateLeachingKgHa`, `phosphorusPotassiumRunoffKgHa`, `nutrientSufficiency`, `phQualityFactor`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to name prior caveats (F-I1/F-I2) that were re-checked |

Note: `lat check` was not run; the lat CLI is not available in this environment and the brief forbids editing `lat.md/`.
