# Stage 3 - GDD accumulation

Whether each day adds heat units from real daily temperature, with the right
base and upper cutoff, shaped by light. **Source-verified**; no runtime probe was
run.

## What works

- `src/farmbench/engine/phenology.ts#gddForDay` (~508-531) is the standard
  rectangle method: `max(0, (min(tMax, upper) + max(tMin, base))/2 - base)`,
  scaled by the bounded growing-season shift `1 + shift/100`. It validates
  finite ordered temperatures and a sane upper cutoff.
- `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` (~1164-1226) divides the
  daily GDD across the four phase ticks, applies the persisted regime's
  growing-season shift, composes solar through
  `src/farmbench/engine/phenology.ts#effectiveGddForDay` (~1147-1184) and applies
  vernalization/photoperiod only for the long-day class. `#solarGddModifier`
  (~1186-1209) is bounded to the sensitivity (clamped to 0..0.25) around
  `AMES_ANCHOR.solarMjPerM2PerDay` (15.3 MJ).
- `src/farmbench/engine/phenology.ts#stageForGdd` (~534-548) maps the fraction
  through `STAGE_GDD_FRACTIONS` (0.15/0.5/0.7/0.95), and `#stageForStandGdd`
  (~650-675) adds the vernalization hold.
- In the live tick, `solarGddModifier` is reached for winter wheat:
  `createAgronomySystem` passes `{ seed, solarMj: weather.solarMj }` for the
  long-day class (`agronomy.ts`, ~1386-1390) and `allowCeiling` is tied to that
  solar input (~1220). This is the partial S-01 remediation the prompt claims;
  it is real but only for one class.
- The upper-temperature cutoff is now disclosed per stand (`upperTempC`) and in
  `get_crop_guide` (`catalog.gdd.upper_c`), closing the old Low.

## Gaps for an agent

- **Solar still paces one response class on the live path.** `quarterlyCropGdd`
  and `cropSolarForDay` now support every class, and
  `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` declares `day_neutral: 0.1`
  (`agronomy.ts`, ~301-306), but the call site passes solar only for `long_day`.
  Every other crop accumulates pure thermal GDD, so the day-neutral sensitivity
  is dead code (Medium, M1; the catalog README documents this as a deliberate
  deferral pending M13-10).
- **The photoperiod factor is fed a phase-shifted day length.** `dayLengthHours`
  expects a Jan-based day-of-year but receives crop-year run days at every
  production call site (`agronomy.ts`, ~1217; `crop-zones.ts`, ~784;
  `observe-views.ts`, ~3343/3361), so the light gate is roughly two months out of
  phase (High, H1).
- **The solar envelope is seasonally phase-shifted.** `clearSkySolarMj` uses
  `8 + 12 * sin(day / 365 * pi)` on run days
  (`src/farmbench/engine/weather.ts`, ~410-416), peaking at run day ~182 (late
  August) instead of the June solstice (~run day 113); the annual mean is
  anchored, the seasonality is not (Medium, M5).
- The zoned-stand path applies no solar modifier at all and no photoperiod
  ceiling (M3, see stage 5).

## Verdict

**Functional** thermal time with the right base/cutoff shape. Light shaping is
live but narrow, and its day-length term is misaligned with the calendar.
