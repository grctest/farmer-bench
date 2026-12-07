# Stage 4 - Infection pressure

Do wetness hours convert into disease infection pressure on the stand?

## What works

- `diseaseInfectionPressure` multiplies thermal share, a wetness term above
  half the profile threshold, canopy susceptibility and inoculum into a 0-1
  value (`src/farmbench/engine/pests.ts:869-902`).
- `cropWeatherStress` supplies the active disease profile, the stand's
  accumulated GDD, the wetness hours and rotation-derived inoculum, then cuts
  pressure by 70% after a recent fungicide
  (`src/farmbench/engine/crop-zones.ts:1629-1658`).
- At harvest, head-blight pressure combines persisted `infectionPressure`
  with a wetness share for wheat/barley and drives the DON/grade outcome
  (`src/farmbench/engine/crop-completion-harvest.ts:948-979`).
- `pestWeatherGrowthFactor` uses wetness for the daily disease growth term
  (`pests.ts:832-863`).

## What is broken or missing

- `canopySusceptibility` defaults to 1 and no caller supplies it
  (`crop-zones.ts:1648-1657`), so stage-specific susceptibility is ignored even
  though the signature supports it.
- `diseaseInfectionPressure` is only reachable through `cropWeatherStress`;
  `pestDegreeDayPressure` (used by advisory and forecast) calls it with
  `leafWetnessHours ?? 0` (`pests.ts:914-920`), so any caller that forgets
  wetness gets zero disease pressure silently rather than an error.
- The agronomy settlement call to `pestPressureComponents` passes no
  `weather` (`src/farmbench/engine/agronomy.ts:1593-1602`), so the disease
  growth term there is weather-blind; wetness enters only through the separate
  `infectionPressure` overlay (`:1610-1613`, `:1669`).

## Fix

- Pass stage-derived canopy susceptibility from the profile.
- Require wetness in `pestDegreeDayPressure` for disease profiles, or make the
  omission explicit.
- Pass `weather` into the settlement `pestPressureComponents` call so one path
  decides disease growth.
