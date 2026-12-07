# Verification - mite seasonality

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- Mite growth is seasonal and thermal, not flat
  (`src/farmbench/engine/bees.ts:1225`, `src/farmbench/engine/apiary-quality.ts:93`).
- Treatment applies immediate (0.83) and cumulative (0.92) efficacy and a 56-day withdrawal
  (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:666`,
  `src/farmbench/engine/bees.ts:1312`).
- Forced treatment condemns honey, docks standing and blocks sale until clearance
  (`src/farmbench/engine/operational-rule-helpers.ts:42`,
  `src/farmbench/engine/food-safety.ts:954`).
- Mite load feeds health debit and winter loss
  (`src/farmbench/engine/bees.ts:443`, `src/farmbench/engine/calibrated-livestock.ts:468`).
- The alert is season-blind (`src/farmbench/engine/bees.ts:883`) and thresholds are inconsistent
  (F39-3).

## What was not verified

- Realised mite trajectories, colony outcomes or profitability for seed 42.

## Search queries used

- `rg MITE_SEASONAL_GAIN|varroaSeasonFactor|MITE_HEALTH_DEBIT` in `src/farmbench/engine`
- `rg manageBeesTreat|forcedTreatment` in `src/farmbench`
- `rg get_bee_treatment_guard|treatmentGuard` in `src/farmbench`
- `rg predictedThresholdDay|treatmentWindowOpen` in `src/farmbench/tools/registry/foundation.ts`

## Evidence summary

Seven stage matrices, four findings, all source-verified. Counts: Critical 0, High 0, Medium 3,
Low 1.
