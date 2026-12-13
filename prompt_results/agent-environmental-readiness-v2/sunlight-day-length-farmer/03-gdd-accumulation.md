# Stage 3 - GDD accumulation

Does each day add heat units from actual daily temperature, with the right base and
upper cutoff, rather than a flat calendar advance?

**Status: works, with a narrowed solar path (L-2).**

## Source trace

- `src/farmbench/engine/phenology.ts#gddForDay(baseTempC, tMinC, tMaxC, upperTempC,
  growingSeasonShiftDays)` computes
  `max(0, (min(tMax, upper) + max(tMin, base))/2 - base)` and scales by
  `max(0, 1 + shift/100)`. It validates finite, ordered temperatures and an upper
  bound above base.
- `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` divides that by four for the
  quarter-day tick, then applies `phenology.ts#effectiveGddForDay`:
  - vernalization progress and photoperiod only when
    `#photoperiodResponseClassForStand` is `long_day`;
  - `solarGdd` only when the caller supplies a solar input.
- The agronomy call site supplies `{ seed, solarMj: weather.solarMj }` **only for
  long-day stands**.
- `src/farmbench/engine/crop-zones.ts` mirrors the long-day treat
  (`effectiveGddForDay` + `vernalizationProgress`) for zoned stands.
- Unrealized heat: GDD accrues only while the seedbed is trafficable and the thermal
  gate is open (`lat.md/crops.md#Crop development`), so cold or waterlogged days are
  lost rather than banked.

## What works

- Real daily temperature drives the increment; the base and upper cutoff are applied
  exactly once; the growing-season shift is bounded.
- `solarGddModifier` is now called from the live degree-day path for long-day stands
  (S-01 partly resolved), bounded to 1 +/- 0.25 by sensitivity.

## Gap (L-2)

`SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` publishes both `long_day: 0.15` and
`day_neutral: 0.1`, and `cropSolarForDay` accepts any response class. But the agronomy
call site passes solar only for long-day stands, so the day-neutral sensitivity is
unreachable and every day-neutral crop develops on pure thermal time. Since winter
wheat is the only long-day crop and cannot mature in-year (L-1), solar currently
changes no harvestable crop. Fix: pass solar for every stand and let the response
class set sensitivity; keep the photoperiod gate long-day-only.

## Verdict

Thermal time is real. Solar pacing is dead for day-neutral crops; see L-2.
