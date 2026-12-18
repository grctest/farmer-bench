# Stage 5 - Varroa carryover

Mite growth into winter and its weight in the loss draw.

Evidence: **source-verified** unless labelled. No runtime probe was run.

## What works

- Mite growth per tick is
  `daily_mite_growth * varroaGrowthFactor(day, tMaxC, treatmentElapsed) * MITE_SEASONAL_GAIN / 4`
  (bees.ts:1305-1320). `varroaSeasonFactor` is a brood-peak Gaussian
  (peak day 190, spread 70) with a 0.08 winter floor and a thermal factor
  (apiary-quality.ts:93-105).
- A running treatment suppresses growth to zero for the 42-day
  `VARROA_TREATMENT_WINDOW_DAYS` (apiary-quality.ts:56-58, 107-144), then
  growth returns to the seasonal rate. Treatment applies an immediate knockdown
  at 2 days and a cumulative efficacy at the end of the window
  (bees.ts:1414-1448; registry-livestock-bees-actions.ts:651-677).
- `MITE_HEALTH_DEBIT_THRESHOLD` = 0.5 gates health damage; below it the colony
  recovers +1 health/tick (bees-mite-constants.ts, bees.ts:432-437).
- Mite load is an explicit winter-loss input (`0.25 * miteShare`,
  calibrated-livestock.ts:597), so untreated mites compound overwinter loss.
- Treatment creates a honey withdrawal enforced at harvest and sale
  (registry-livestock-bees-actions.ts:679-688; registry-apiary-harvest.ts:36-58).

## Gaps for an agent

- **`predictedThresholdDay` is always null**, and `treatmentWindowOpen` uses
  three different thresholds across surfaces (0.25 observation, 0.3 quality
  tool, 0.5 damage gate) - **L2 (prior), Low**.
- **`calibratedVarroaEfficacy` has no callers** and the treat output labels the
  catalog immediate efficacy as `calibratedEfficacyPct` - **N12, Low**.
- `MITE_SEASONAL_GAIN` = 26, `VARROA_BROOD_PEAK_DAY` = 190,
  `VARROA_BROOD_SPREAD_DAYS` = 70 and `VARROA_WINTER_GROWTH_FLOOR` = 0.08 are
  code constants with no catalog provenance; the apiary catalog's own
  provenance is `estimate` / `confidence: low` (apiary.json:32). The mite
  growth rate is therefore effectively hand-tuned. Mentioned here; not
  separately filed.

## Verdict

**Functional.** Mite pressure is season-shaped, treatment-gated, health-
damaging and explicitly carried into winter loss. The weak points are the
placeholder threshold projection and the uncalibrated growth constants.
