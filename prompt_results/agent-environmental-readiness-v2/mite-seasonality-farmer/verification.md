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

## Enhancement pass

- **Re-verified (source-verified):** the apiary mite alert gate and severity
  (`src/farmbench/engine/bees.ts:883-897`); quality-tool seasonality
  (`src/farmbench/tools/registry/foundation.ts:824-833`); the season-factor maths
  (`src/farmbench/engine/apiary-quality.ts:93-103`); mite-growth wiring
  (`src/farmbench/engine/bees.ts:1224-1228`); the health debit (`:440-446`); the treat handler's
  immediate knockdown and 224-tick (56-day) withdrawal
  (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:666-672,729,739-741`); engine
  cumulative clearance (`src/farmbench/engine/bees.ts:1312-1345`); forced-treatment condemnation
  (`src/farmbench/engine/operational-rule-helpers.ts:39-55`;
  `registry-livestock-bees-actions.ts:691-706,773-790`); the residue/sale block
  (`src/farmbench/engine/food-safety.ts:932-969`).
- **Could not be re-verified:** realised mite trajectories, colony outcomes or profitability for
  seed 42 - runtime was not re-probed.
- **Queries used:** grep
  `MITE_HEALTH_DEBIT_THRESHOLD|MITE_SEASONAL_GAIN|WINTER_RISK_MITE_THRESHOLD|varroaSeasonFactor|predictedThresholdDay|treatmentWindowOpen`
  over `src/farmbench`; grep
  `MITE_GROWTH_HEALTH_FLOOR|MITE_HEALTH_DEBIT_PER_TICK|VARROA_WINTER_GROWTH_FLOOR|VARROA_BROOD_PEAK_DAY|VARROA_BROOD_SPREAD_DAYS`
  over `src/farmbench/engine`; direct reads of the cited files.
- **Evidence-class summary:** every material claim remains source-verified; nothing was added as
  runtime-probed, committed-artifact or historical. Dispositions: confirmed 3, corrected 1,
  invalidated 0, new 1.
