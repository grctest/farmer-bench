# Stage 2 - Mite growth: seasonal or flat?

Verdict: **WORKS** - seasonality exists, applied by the caller.

## Evidence

- `updateColony` (`bees.ts` 428-457) applies `update.miteGrowth * healthFeedback`
  and caps at 1. It has no season of its own.
- The apiary tick supplies
  `miteGrowth = daily_mite_growth * varroaSeasonFactor(day, wx.tMaxC) *
  MITE_SEASONAL_GAIN / 4` (`bees.ts` 1319-1323), with
  `MITE_SEASONAL_GAIN = 26` (73).
- `varroaSeasonFactor` (`apiary-quality.ts` 93-104) is a Gaussian bell around
  `VARROA_BROOD_PEAK_DAY = 190` with `VARROA_BROOD_SPREAD_DAYS = 70`, floored at
  `VARROA_WINTER_GROWTH_FLOOR = 0.08`, multiplied by a thermal term
  `0.5 + 0.5 * clamp((tMaxC - 5) / 20)` when a temperature is supplied.
- Catalog `daily_mite_growth` is 0.001 (`apiary.json` 17) with `estimate`/`low`
  provenance (32).

So pressure rises around warm brood months and stalls in winter - not a flat
constant. With the gain, a peak-season colony grows `0.001 * 1 * 26 / 4 =
0.0065` mite load per tick (2.6%/day), reaching the 50% damage gate from 0.1 in
only a few weeks, so treatment timing matters.

## What is broken for an agent

`VARROA_BROOD_PEAK_DAY` is consumed as a raw run day with no calendar
conversion and no documented basis (`apiary-quality.ts` 53-55, 95). In the
March-start run calendar run day 190 is September 6; if the constant was
authored as a Jan-based day of year it would mean July 9. The function has no
way to tell. The alert path also omits temperature, so it reports the full
thermal factor on cold days (F39-02).

## Fix

- Convert the constant through the shared calendar (`runDayFromJanDayOfYear`)
  or rename/document it as a run day, and pass `tMaxC` in the alert path
  (F39-02).
