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

## Enhancement pass

Re-verified the report against the current tree; runtime not re-probed (seed 42 · current ruleset · standard diversified farm · 365 days).

- Re-verified in source: `catalog/data/products/fertilizer.json:5-16`; `engine/fertilizer.ts:6-85`; `engine/crop-operations.ts:440-565`; `engine/nutrient-timing.ts:90-126,290-331,377-463`; `engine/soil.ts:745-788`; `engine/crop-nutrients.ts:92-125`; `tools/registry-work-orders.ts:1190-1397,1480-1499,1603-1629`; `engine/state/storage-state.ts:198-200`.
- All eight original findings re-derived as still true; none invalidated. N-6's cited range was corrected (the function ends at 125, not 110); N-2's scope was extended (expiry is caller-driven because lots carry no expiry metadata).
- New findings: none.
- Could not be verified: dispatcher success, economic return for seed 42, terminal-state reachability. No runtime probe authorized.
- Grep/read queries used: `nitrogenRetentionFactor|nitrogenRetentionForApplication|rainMmBeforeIncorporation`, `ureaIncorporationEfficacyFromHistory`, `FERTILIZER_MAX_RATE_LB_PER_ACRE`, `isFertilizerProductExpired`, `productExpiryDay|expiryDay|expiryYearIndex`, `nitrogenFruitSetFactor`, `applyNutrientFlux`, `reservedQuantityLb`.
- Evidence-class summary: source-verified for every re-checked claim; no committed-artifact, runtime-probed or historical evidence used.
