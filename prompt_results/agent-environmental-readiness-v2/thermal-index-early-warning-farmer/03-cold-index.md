# Stage 3 - Cold index

## What works (source-verified)

- `coldStressIndex(tempC, windMps)` is the NWS wind-chill formula with a
  calm-wind guard that returns the air temperature below 1.34 m/s
  (`src/farmbench/engine/livestock-depth.ts:290-297`).
- `stressIsDangerous(index, 'cold')` compares with
  `COLD_DANGER_WINDCHILL_C` (-12 C) (`livestock-depth.ts:300-306`), and the live
  livestock tick uses it: a dangerous wind chill adds a health/mortality penalty
  that windbreaks and shelter reduce
  (`src/farmbench/engine/livestock-tick.ts:236-252`).
- The tick publishes a `COLD_STRESS_DANGER` night notice naming the wind chill,
  the air minimum and the shelter remedy, and the notice maps to
  `manage_livestock` (`livestock-tick.ts:295-307`,
  `src/farmbench/engine/observe-alerts.ts:4470`).
- The observation and `get_herd_status` publish the same cold danger boolean
  (`observe-views.ts:4171`, `foundation.ts:607`) and the status tool publishes
  the threshold.

## Gaps for an agent

- **One threshold for every species and age.** `-12 C` is used unchanged for
  calves, poultry, shorn sheep and adult cattle (Medium/Low, L2).
- **Warning is post-hoc.** The notice fires in the same Night tick that applies
  the penalty; there is no forecast cold alert, unlike the partial heat-window
  alerts (Medium, M1).
- **One daily wind value.** The index uses the day's tMin and a single windMs,
  so a windy night inside a calm day is not distinguished (Low, adjacent to
  L2).
- The cold threshold is not published in the observation (only in
  `get_herd_status`), so an agent reading the observation cannot compute a cold
  margin (Low, L5).

## Verdict

**Functional**: the cold index is live, consequential, and shelter relief is
real. Its warning timing and species calibration are the remaining gaps.
