# Findings and fixes - mite seasonality

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 0 High, 3 Medium, 2 Low.

---

## F39-01 (Medium) - Treatment does not suppress mite growth during its 42-day window

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#createApiarySystem` (1407-1441);
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`
  (673-675, 742-748, 817-821).
- Why: `updateColony` applies normal seasonal mite growth every tick, and the
  treatment block adds that growth back as `accumulatedMiteGrowth` at the end:
  `miteLevel = startingMiteLevel * (1 - cumulative_efficacy) +
  accumulatedMiteGrowth`. In peak season the growth over 42 days can exceed
  the 92% knockdown, leaving more mites than before. The tool reports
  `miteLevelAfterTreatment = starting * (1 - immediate_efficacy)` with no
  growth, which is optimistic.
- Exact fix: scale or zero mite growth while `miteTreatment` is active, and
  report the projected end level including expected growth.
- Positive regression: a peak-season treatment ends below its starting level.
- Negative regression: a treatment in winter ends at 8% of the starting level.

## F39-02 (Medium) - Seasonal peak constant has no documented day basis; alert omits temperature

- Evidence class: source-verified.
- Location: `src/farmbench/engine/apiary-quality.ts` (53-55, 93-104);
  `src/farmbench/engine/bees.ts` (893, 1319-1323); calendar
  `src/farmbench/core/calendar.ts` (243-275).
- Why: `VARROA_BROOD_PEAK_DAY = 190` and `VARROA_BROOD_SPREAD_DAYS = 70` are
  consumed as raw run days. In the March-start run calendar day 190 is
  September 6; a Jan-based day of year would be July 9. The code never
  converts or documents which it means, so the brood-season curve may be ~59
  days off. The alert calls `varroaSeasonFactor(day)` without `tMaxC`, so its
  published percentage ignores the thermal term the growth path applies.
- Exact fix: document the constant as a run day or convert it with
  `runDayFromJanDayOfYear`, and pass the day's tMax in the alert.
- Positive regression: the alert's season percentage equals the growth path's
  for the same day and weather.

## F39-03 (Medium) - `predictedThresholdDay` is a permanent stub

- Evidence class: source-verified.
- Location: `src/farmbench/tools/registry/foundation.ts` (860-862);
  `src/farmbench/engine/observe-views.ts` (3830-3832).
- Why: both reads publish `predictedThresholdDay: null` unconditionally, so the
  one field that would support seasonal treatment timing is never computed even
  though the current growth rate and mite level are available.
- Exact fix: project `ceil((threshold - miteLevel) / dailyGrowth)` clamped to
  the season and return it (null only when growth is zero or already above
  threshold).
- Positive regression: a colony at 0.3 in peak season reports a finite day.

## F39-04 (Low) - Alert threshold is season-insensitive

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts` (893-907).
- Why: `miteWatchLevel = MITE_HEALTH_DEBIT_THRESHOLD / 5` (0.1) fires at the
  same load in winter and summer; only the *severity* label reads the season.
  In winter the population is small and the same load is less urgent, so the
  alert can over-fire in the cold months.
- Exact fix: scale the watch level by `varroaSeasonFactor` or state the season
  in the threshold band.

## F39-05 (Low) - `get_bee_treatment_guard` does not exist

- Evidence class: source-verified.
- Location: prompt symbol; current tree `registry-livestock-bees-actions.ts`
  (586-609) and `foundation.ts` (860-870).
- Why: the guard is exposed only through `manage_bees treat` refusals and
  `miteDynamics`, not as the named tool. Symbol drift; the information exists
  but there is no single pre-flight guard read.
- Exact fix: add a `get_bee_treatment_guard` read (or rename the documented
  symbol) returning next treatment day, withdrawal end and active treatment.
