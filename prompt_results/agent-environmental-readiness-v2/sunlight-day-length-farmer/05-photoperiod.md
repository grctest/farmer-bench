# Stage 5 - Photoperiod

Whether day length actually accelerates or delays flowering-stage transitions
for sensitive crops. **Source-verified**; no runtime probe was run.

## What works

- `src/farmbench/engine/phenology.ts#photoperiodFactor` (~1095-1113) returns
  `clamp(dayLength / critical, 0, 1 + sensitivity)`: long days accelerate up to a
  bounded ceiling, short days slow toward zero.
- `src/farmbench/engine/agronomy.ts#photoperiodResponseClassForStand` (~293-299)
  classifies a stand from its vernalization flag (winter-wheat id fallback), and
  `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` (~301-306) carries the solar
  sensitivity. The long-day class gets `WINTER_WHEAT_CRITICAL_DAY_HOURS` (12) and
  `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY` (0.5) from
  `src/farmbench/engine/chill-photoperiod.ts` (~14-17).
- `allowCeiling` is true only when a solar input exists (`agronomy.ts`, ~1220),
  so the >1 acceleration is tied to real radiation on the whole-field path.
- `lat.md/crops.md#Crop development` records that winter wheat is the only
  light-sensitive (long-day) crop and that a day-neutral counterfactual is
  light-blind.

## Gaps for an agent

- **The day-length input is on the wrong calendar basis (High, H1).**
  `dayLengthHours` (chill-photoperiod.ts, ~25-40) computes declination as
  `-0.4093 * cos(2*pi/365 * (dayOfYear + 10))`, which is a Jan-based formula
  (shortest day at dayOfYear 355 = Dec 21), but production passes crop-year run
  days (March 1 = 1). Consequences at 42.03 N:
  - run day 1 (Mar 1): 9.0 h returned vs 11.0 h from
    `daylightHoursForRunDay`;
  - run day 172 (Aug 19): 15.1 h vs 13.5 h;
  - the returned day length peaks around run day 172 (mid-August) and bottoms
    around run day 355 (mid-February), ~60 days out of phase.

  A winter wheat stand planted mid-September therefore sees ~15 h and a >1
  photoperiod factor (acceleration) when the real day length is ~12.5 h, and in
  spring it sees short-day penalties when real days are long. The engine already
  owns the correct conversion: `src/farmbench/core/calendar.ts#janDayOfYearFromRunDay`
  (~226-232) and `#daylightHoursForRunDay` (~167-183, used by
  `observe-alerts.ts`, ~341, and `scheduler/capacity.ts`, ~485).
- **The context is still not exposed.** No tool publishes the stand's
  `photoperiodResponseClass` or `criticalDayLengthHours`; `get_field_status`,
  `get_climate` and `get_crop_guide` publish no day length at all. The
  observation publishes `dayLengthHours` and `photoperiodFactor`
  (`observe-views.ts`, ~3343/3360) but computed with winter-wheat constants for
  every stand and without a class label (Medium, M2).
- **The zoned path caps the response.** `advanceZoneTick`
  (`crop-zones.ts`, ~775-792) applies photoperiod without `allowCeiling`, so a
  zoned stand can never exceed 1.0 even on long days, and it applies no solar
  modifier (Medium, M3).
- **No in-year payoff.** With only one light-sensitive crop and that crop unable
  to mature inside 365 days, photoperiod has no observable economic effect in
  the scored horizon (Critical, C1).

## Verdict

**Coded but misphased and effectively inert**: the mechanism exists and gates
GDD, but its day-length curve is ~two months out of phase and its only crop
cannot complete in the run.
