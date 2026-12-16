# Stage 3 - GDD accumulation

## What works (source-verified)

- `src/farmbench/engine/phenology.ts#gddForDay(base, tMin, tMax, upper, shift)`
  is the standard rectangle method: `max(0, (min(tMax, upper) + max(tMin, base))/2 - base)`,
  with a bounded growing-season shift of `1 + shift/100`. It validates finite
  ordered temperatures and a sane upper cutoff.
- `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` divides the daily GDD
  into the four phase ticks, applies the persisted regime's growing-season
  shift, and passes a solar input for the long-day class:
  `solarGdd = cropSolarForDay(...)` with `baselineSolarMj = AMES_ANCHOR.solarMjPerM2PerDay`
  (15.3 MJ). `src/farmbench/engine/phenology.ts#solarGddModifier` bounds the
  solar effect at +-25% sensitivity (clamped 0..0.25).
- `#stageForGdd(gdd, target)` maps the fraction to planted/emergence/vegetative/
  flowering/grain_fill/mature through `STAGE_GDD_FRACTIONS`.
- `#stageForStandGdd` adds vernalization gating so a winter crop is not
  harvest-ready before chilling is satisfied.

## Gaps for an agent

- The solar modifier is only supplied for the `long_day` response class
  (`agronomy.ts` lines 1387-1389); every other crop accumulates purely thermal
  GDD even though solar radiation varies substantially. The doc frames solar as
  a pacemaker; in code it paces one crop (Medium).
- The upper-temperature cutoff defaults to infinity for crops without one,
  which is correct agronomy, but the readout does not disclose which crops have
  a cutoff (Low).

## Verdict

**Functional**: real daily thermal time with the right base/cutoff shape.
