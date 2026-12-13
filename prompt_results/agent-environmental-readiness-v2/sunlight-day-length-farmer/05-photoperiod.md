# Stage 5 - Photoperiod

Does day length actually accelerate or delay flowering stage transitions for sensitive
crops?

**Status: wired for long-day stands; effectiveness is limited by the ceiling choice
(L-5) and the horizon (L-1).**

## Source trace

- Day length: `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours` uses the
  standard declination formula at the given latitude; Ames is 42.03 N
  (`calibrated-weather.ts#AMES_ANCHOR`), so the annual range is roughly 9 to 15 hours.
- Response: `phenology.ts#photoperiodFactor(dayLength, critical, sensitivity)` returns
  `clamp(dayLength / critical, 0, 1 + sensitivity)`.
- Application: `phenology.ts#effectiveGddForDay` multiplies thermal GDD by the
  photoperiod factor, capped at 1 unless `allowCeiling`. `agronomy.ts#quarterlyCropGdd`
  passes `allowCeiling` only when a solar input is present, and passes photoperiod only
  for long-day stands. Winter wheat uses a 12-hour critical day and 0.5 sensitivity
  (`chill-photoperiod.ts#WINTER_WHEAT_CRITICAL_DAY_HOURS`,
  `#WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY`).
- Zoned stands: `src/farmbench/engine/crop-zones.ts` applies the same factor without
  `allowCeiling`.

## What works

- Below 12 hours the factor is below 1, so short fall/winter days slow development; above 12 hours it reaches 1 (or up to 1.5 with the ceiling enabled). This is a genuine day-length response, not a label.
- The `lat.md/tests` suite pins that winter wheat maturity responds to day length and that a day-neutral counterfactual is light-blind. The audit did not run tests; this is a doc-level claim.

## Gaps

- L-5: the same helper returns a capped or uncapped factor depending on the call site, so the published `photoperiodFactor` in observation (uncapped) can disagree with the applied factor (capped) for the same day. Make the ceiling explicit and publish the applied value.
- L-3: the observation computes the factor with winter-wheat constants for every crop, so a day-neutral crop shows a photoperiod response that `quarterlyCropGdd` never applies.
- L-1: the only sensitive crop cannot flower and mature inside the year, so the response has no harvest consequence in a one-year run.

## Verdict

The mechanism is live for winter wheat. Publish the applied factor, gate the readout by response class, and give the sensitive crop a reachable harvest.
