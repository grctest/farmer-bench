# Stage 4 - Vernalization

Do winter/requirement crops accumulate vernalization hours and gate stem extension until
satisfied?

**Status: the gate works; the payoff is unreachable in a one-year run (L-1).**

## Source trace

- Requirement: `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`
  (600) and `src/farmbench/engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS` (same value).
- Accumulation: on Night ticks the agronomy pass credits
  `nightChillHoursForSoilTemp` - 24 h when soil is below
  `chill-photoperiod.ts#CHILLING_SOIL_TEMP_C` (7 C), otherwise
  `24 * WARM_NIGHT_CHILL_SHARE` (0.15, i.e. 3.6 h). The value is persisted on
  `stand.vernalizationHours` and is irreversible per the comment in
  `agronomy.ts#chillingHoursSincePlanting`.
- Progress: `phenology.ts#vernalizationProgress` clamps `hours / required` to 0..1;
  `#vernalizationSatisfied` is true at 1.
- Gate: `phenology.ts#stageForStandGdd` maps a candidate stage back to `vegetative`
  while vernalization is unsatisfied and the candidate is flowering, grain fill or
  mature. `effectiveGddForDay` also multiplies thermal GDD by the progress fraction,
  so an unsatisfied winter crop accumulates only the vernalized share.
- Observation: the field block publishes `vernalizationFraction`.
- Fallback: `agronomy.ts#chillingHoursSincePlanting` is an elapsed-day proxy using
  today's soil temperature, used only when `vernalizationHours` is undefined
  (`??`, and 0 is defined, so modern stands never use it).

## What works

- Chill is persisted daily, warm nights count less, and the flowering/maturity gate is
  enforced in one place.
- A warm autumn shows as a stalled stand with a diagnosable fraction rather than an
  unexplained label.

## Gap (L-1)

Winter wheat is the only crop with `vernalization_included: true`. Its catalog
planting window is Aug 25-Oct 5 and its harvest window is Jul 5-20 with
`year_offset: 1` (`src/farmbench/catalog/data/crops/winter_wheat.json`), and its GDD
target is 1650. A season that starts on Jan 1 and ends Dec 31 can plant it in the
fall but never reaches next July's harvest. The vernalization and photoperiod gates
are therefore observable but cannot pay off inside the scored horizon, and there is no
light-driven counterfactual test that would show what the gate is worth.

## Verdict

Functional gate, unreachable payoff. See L-1 for the horizon fix.
