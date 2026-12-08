# Verification: `fertilizer-p2o5` / `fertilizer-k2o`

## Fixed evidence setup

- Seed: **42**; ruleset: **current**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized; nothing was executed. There are no runtime-probed claims.

## What was verified (source-verified)

- Catalog identity and price authority: fertilizer.json:17-40; fertilizer.ts:6-21; input-market.ts:661.
- Purchase → inventory: input-market.ts:595-932, 1048-1133.
- Conversion and application: fertilizer.ts:74-84; crop-operations.ts:448-565; soil.ts:683-692, 747-788.
- Runoff thresholds and transport: soil.ts:1355, 1357, 1379-1456; callers agronomy-field-weather.ts:358, automation.ts:299.
- Uptake and removal: crop-nutrients.ts:192, 264; nutrient-demand.ts:296-302.
- Observation/NAV/invariants: observe-views.ts:2197; scoring.ts:70-116; state/invariants.ts:3.

## What could not be verified

- Dispatcher success for any path (no probe).
- Full provider schema key coverage for `fertilise_field` (generated fallback data not enumerated).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability over 365 days (no run).

## Queries used

Content searches for `fertilizerNutrientApplication`, `p2o5KgHaToElementalPKgHa`, `k2oKgHaToElementalKKgHa`, `phosphorusPotassiumRunoffKgHa`, `runoffForField`, `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA`, `nutrientSufficiency`, `fertilizerMaxRateLbPerAcre`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | prior F-I2 caveat, re-checked against source |

`lat check` was not run; the lat CLI is unavailable and the brief forbids editing `lat.md/`.

## Enhancement pass

Re-verified the report against the current tree; runtime not re-probed (seed 42 · current ruleset · standard diversified farm · 365 days).

- Re-verified in source: `engine/soil.ts:1335-1456` (thresholds, managed gate, runoff math); `engine/agronomy-field-weather.ts:150-160,335-374`; `engine/crop-operations.ts:590-636`; `engine/observe-views.ts:2185-2209`; `engine/observe-alerts.ts:1137-1161`; `engine/crop-nutrients.ts:92-125`; `engine/nutrient-timing.ts:418-449`; `tools/registry-work-orders.ts:1190-1320,1603-1629`.
- PK-3 corrected: `nutrient:status:<field>` alert exists at `observe-alerts.ts:1149-1161` (pool-threshold, not runoff/sufficiency); PK-5 line range corrected.
- New: NEW-01 (Low) - the field-status runoff readout bypasses the managed-field gate used by settlement, so a bare field can display loss that is never applied.
- Could not be verified: dispatcher success, economic return for seed 42, terminal-state reachability. No runtime probe authorized.
- Grep/read queries used: `phosphorusPotassiumRunoffKgHa`, `runoffForField`, `managedField`, `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA`, `phosphorusStratification`, `updatePhosphorusStratification`, `nitrogenFruitSetFactor`, `fertilizerMaxRateLbPerAcre`, `phosphorusKgHa|potassiumKgHa`.
- Evidence-class summary: source-verified for every re-checked claim; no committed-artifact, runtime-probed or historical evidence used.
