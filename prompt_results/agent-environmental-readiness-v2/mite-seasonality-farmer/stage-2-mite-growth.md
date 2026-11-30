# Stage 2 — Mite growth (mite-seasonality farmer)

**Purpose.** Does mite pressure rise in warm brood months and stall in cold months, or is it a flat constant?

## What works

`varroaSeasonFactor(day, tMaxC)` (`apiary-quality.ts:87-99`) is a Gaussian warm-brood curve centred on `VARROA_BROOD_PEAK_DAY=190`, spread 70 days, winter floor 0.08, with a thermal multiplier; runtime probe `day190=1`, `day1=0.081`. `createApiarySystem` applies `miteGrowth = rules.daily_mite_growth * varroaSeasonFactor(day, wx.tMaxC) * MITE_SEASONAL_GAIN(26) / 4` (`bees.ts:60-63,1119-1123`), and `updateColony` adds it scaled by a health feedback floor (`bees.ts:344-351`). `MITE_HEALTH_DEBIT_THRESHOLD=0.5` gates the health debit (`bees-mite-constants.ts`; `bees.ts:352-358`). Observation publishes `varroaSeasonFactor` (`observe-views.ts:2068`). `source-verified` + `runtime-probed`; `lat.md/livestock.md#Apiary`.

## What is broken / missing

**OPEN F39-02 (MEDIUM) — mite alert fires all summer irrespective of infestation.** `apiaryAlerts` (`bees.ts:771-780`) pushes a mite alert when `colony.miteLevel > WINTER_RISK_MITE_THRESHOLD || varroaSeasonFactor(state.clock.day) >= 0.7`. Since `varroaSeasonFactor(190)=1` and stays ≥0.7 across warm months, the second clause is true for every colony at any mite load, so the alert loses signal value exactly when treatment timing matters. `source-verified` + `runtime-probed`.

## How to fix

Gate the alert on actual infestation/trend (e.g. `miteLevel > threshold` or `ApiaryObservation.miteDynamics.predictedThresholdDay` approaching) and use `varroaSeasonFactor` only to scale severity/wording, not as a standalone trigger.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Seasonal curve live, not a flat constant. Works. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the mite alert still fires all summer at any load and the quality tool omits seasonality.
