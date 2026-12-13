# Verification - corn -> soybean rotation seam

## Method

Source-first audit of the current tree per the prompt contract:

1. Read the relevant non-test `lat.md/` sections (`crops.md` crop quality/rotation memory, `land-water.md` crop history and rotation, `nutrient-herd-detail.md` timing and retention, `plan-prompts.md` crop entities, `entity-readiness-implementation.md`).
2. Traced the public tool surface (`plant_field` and harvest completion in `src/farmbench/tools/registry-work-order-planting.ts`) -> handler -> engine helpers -> scheduler -> persisted `FieldState` -> observation -> invariants.
3. Read exact source: `src/farmbench/engine/field-history.ts` (whole), `src/farmbench/engine/yield.ts:30-90,325-390`, `src/farmbench/engine/crop-nutrients.ts:220-420`, `src/farmbench/engine/nutrient-demand.ts:510-560`, `src/farmbench/engine/crop-completion-harvest.ts:140-175,580-700`, `src/farmbench/engine/crop-completion.ts:1490-1570`, `src/farmbench/engine/crop-operations.ts:1470-1500`, `src/farmbench/engine/crop-zone-commit.ts:200-300,610-640`, `src/farmbench/engine/crop-quality.ts:1635-1700`, `src/farmbench/engine/state/field-state.ts:115-170,430-445`, `src/farmbench/engine/state/invariants-extra.ts:2130-2200`, `src/farmbench/tools/registry-work-order-planting.ts:1440-1490`, `src/farmbench/tools/registry-work-orders.ts:120-145`, `src/farmbench/engine/observe-views.ts:2500-2530`, `src/farmbench/catalog/data/crops/soybean.json`.

## Persona / evidence parameters

| Parameter | Value |
|---|---|
| Seed | 42 (recorded; not executed) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts:67`) |
| Opening scenario | `standard` (`src/farmbench/runner/difficulty.ts:44`) |
| Horizon | 365 days |
| Runtime probe | **not re-probed** |

## Evidence classes

All material claims are **source-verified**; the double-count and saturation statements are source-derived arithmetic.

## Stale prior caveat

The batch prompt's "remaining caveat" says CS-01 is "continuous-corn 5/10/15% penalty has no live harvest caller". That is **not reproducible**: `harvestedYield` is called with the rotation context from the harvest settlement (`src/farmbench/engine/crop-completion-harvest.ts:604-609`) and `continuousCornYieldFactor` is reached through `continuousCornFactorForHistory` (`src/farmbench/engine/yield.ts:64-70`). The continuous-corn ladder is live. CS-01 in this report is assigned to the separate dead establishment-quality path.

## Query log (read/grep only)

`withFieldHistory`, `withFieldHistoryOncePerCropYear`, `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance`, `plantingRotationQuality`, `withPlantingHistoryQuality`, `initialQuality`, `continuousCornYieldFactor`, `consecutiveCornSeasons`, `continuousCornFactorForHistory`, `harvestedYield`, `settleCropNutrientsAtHarvest`, `cropNitrogenFixationFraction`, `legumeNCreditForCrop`, `nitrogen_credit_lb_ac`, `ROTATION_INTERVAL_YEARS`, `rotationPolicy`.

## Not verified

- Any runtime replay of corn -> soybean -> corn -> soybean, actual yield outcomes, or profitability.
- Whether a normal agent discovers `rotationPolicy: 'strict'`.

## Counts

Critical 0, High 1, Medium 0, Low 2. Overall **Partially functional**; economics **not established**.
