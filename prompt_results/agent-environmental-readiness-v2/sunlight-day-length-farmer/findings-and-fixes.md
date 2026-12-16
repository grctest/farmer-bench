# Findings and fixes - sunlight and day length

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Critical

### C1. The only light-sensitive crop cannot mature in one crop year, so photoperiod/vernalization are inert

- Evidence: `lat.md/crops.md#Crop development` records that winter wheat is the
  only light-sensitive (long-day) crop and that "in-year maturity on seed 1
  remains unreachable"; the prompt's Critical caveat repeats it.
  `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` is
  600 h and the long-day gate requires `WINTER_WHEAT_CRITICAL_DAY_HOURS`
  (source-verified in `agronomy.ts#quarterlyCropGdd`), while the calendar is a
  365-day March-February year.
- Impact: the light-paced tech tree has no settleable outcome in the scored
  horizon; an agent that plants winter wheat cannot reach harvest.
- Fix: recalibrate the winter-crop requirements (chilling hours, critical day
  length, planting window) so a fall planting matures within 365 days on a
  typical seed, or explicitly mark winter wheat as a non-harvestable cover/forage
  in-year with a field-status flag and price it accordingly. Add a light-driven
  counterfactual lens (`COUNTERFACTUAL_LENSES` in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts`) that varies
  photoperiod/vernalization and asserts a positive delta.

## Medium

### M1. Solar radiation modifies GDD for one response class only

- Evidence: `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` passes the
  solar input only in the `long_day` branch (lines 1387-1389); other classes
  accumulate pure thermal GDD. `src/farmbench/engine/phenology.ts#solarGddModifier`
  is otherwise general.
- Fix: supply the solar input for every class with class-specific sensitivity
  from `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` (day-neutral can use a small
  value), or state in the readout that solar pacing is winter-wheat-only.

### M2. Photoperiod context is not exposed to the agent

- Evidence: no tool output includes response class, critical day length or the
  current photoperiod factor; the field observation shows stage and GDD only.
- Fix: add `photoperiodResponseClass`, `criticalDayLengthHours`,
  `dayLengthHours` and `photoperiodFactor` to the stand readout in
  `src/farmbench/engine/observe-views.ts`, labelled `advisory-projection`.

## Low

### L1. Two constants for one chilling requirement

- Evidence: `WINTER_WHEAT_CHILLING_HOURS` in `agronomy.ts` and
  `VERNALIZATION_REQUIRED_CHILLING_HOURS` in `phenology.ts`.
- Fix: derive one from the other (or import the phenology constant).

### L2. Latitude basis undisclosed and 0.03 N off the anchor

- Evidence: `DAYLIGHT_LATITUDE_DEG` (42) vs `AMES_ANCHOR.latitudeDeg` (42.03).
- Fix: use the anchor constant and publish it in the field status.

## Checked and working

- `gddForDay` is real daily thermal time with base and upper cutoff.
- `stageForGdd`/`stageForStandGdd` drive stage state that gates kill, pest and
  harvest windows.
- `vernalizationProgress` and `photoperiodFactor` gate the long-day crop in the
  live tick, with cumulative chill persisted.
- `solarGddModifier` is called in the live degree-day path for the long-day
  class.
