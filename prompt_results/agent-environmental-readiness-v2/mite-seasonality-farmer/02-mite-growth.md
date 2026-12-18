# Stage 2 - Mite growth

Question: does mite pressure rise in warm brood months and stall in cold months,
or is it a flat constant daily rate? Source-verified; no runtime probe was run.

## What works

- The colony tick passes
  `daily_mite_growth * varroaGrowthFactor({ day, tMaxC, treatmentElapsedDays }) * MITE_SEASONAL_GAIN / 4`
  as `miteGrowth` (`src/farmbench/engine/bees.ts#updateColony`, 1305-1320), and
  `BeeUpdate.miteGrowth` is a real input to the colony update (401-407).
- `varroaSeasonFactor(day, tMaxC)` (`src/farmbench/engine/apiary-quality.ts`
  93-105) is a Gaussian around `VARROA_BROOD_PEAK_DAY` 190 with
  `VARROA_BROOD_SPREAD_DAYS` 70, floored at `VARROA_WINTER_GROWTH_FLOOR` 0.08,
  times a thermal factor `0.5 + 0.5 * clamp((tMaxC - 5) / 20)`. So the peak
  season grows roughly 12x the winter floor before temperature, and cold months
  nearly stall rather than fully stop.
- `updateColony` (424-431) multiplies growth by `healthFeedback =
  max(MITE_GROWTH_HEALTH_FLOOR, 1 - healthPct/100)` and caps the level at 1, so
  damaged colonies accrue mites faster while the floor prevents full health
  from arresting growth - the behaviour the constant's comment claims.
- Treatment suppression is live: `varroaGrowthFactor` composes the season
  with `varroaTreatmentGrowthFactor` (`apiary-quality.ts` 107-144), which
  returns `VARROA_TREATMENT_GROWTH_SHARE` 0 inside the 42-day window and 1
  after. Covered by `tests/unit/engine/apiary-varroa-treatment.test.ts` and
  `tests/unit/engine/bees-w7-environmental.test.ts` (summer delta > 5x winter).
- `lat.md/environmental-systems.md#Environmental readiness integration` (line
  55) cites `varroaSeasonFactor` as the live seasonal settlement path, and
  `lat.md/livestock.md#Apiary` (line 53) documents the treatment-window math.

## Gaps for an agent

- The seasonal shape is not catalog-backed: peak day, spread, winter floor,
  health floor and `MITE_SEASONAL_GAIN` 26 are code literals
  (`apiary-quality.ts` 48-58, `bees.ts` 78-79), and none are published in the
  apiary read (Low, L2).
- Growth is additive (`miteLevel + growth`), never multiplicative in the mite
  level, so the model cannot reproduce Varroa's exponential build-up; the fixed
  26x gain is the only amplification (folded into L2).
- The published season factor differs by call site because only some pass
  `tMaxC` (Low, L3).
- The treatment-window length is a hardcoded 42 rather than the catalog field,
  and the window-edge tick's growth is still added to the knockdown
  (Medium, M1).

## Verdict

**Functional**: mite pressure really tracks warm brood months and nearly stalls
in winter; it is not a flat constant. The remaining issues are calibration
provenance and treatment-window coupling, not seasonality.
