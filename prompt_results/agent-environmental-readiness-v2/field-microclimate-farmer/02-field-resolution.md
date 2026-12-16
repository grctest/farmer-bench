# Stage 2 - Field resolution

## What works (source-verified)

- `src/farmbench/engine/weather.ts#weatherForField` resolves the regional series
  through `weatherForRunDay` (regime-aware) and then applies `fieldWeather` with
  the field's profile, so a forecast or settlement read for a field is
  field-level.
- `fieldWeather` validates day/field/day-match, adds a seeded +-1 C temperature
  offset per field, and applies the profile's elevation, frost pocket and
  precipitation factor.
- `settleFieldWeatherAndSoil` uses `weatherForField` with the resolved profile,
  so the agronomy settlement is profile-aware.

## Gaps for an agent

- **Several live paths skip the profile.** `dailyWeather` direct callers (e.g.
  `greenhouseDiseaseFactorForDay`, `forecastWeather` without field options) and
  `weatherForRunDay` callers bypass `fieldWeather`; the profile matters only
  where `weatherForField` is used (Medium - the prompt's caveat).
- The default grid cell-weather path (`cellWeatherInputs` without `standard`)
  derives its own deltas via `cellDelta` and ignores the field profile except
  through `locationM`; the profile-aware `standardCellWeatherFor` is advisory
  only (Medium, shared with the convective audit H1).

## Verdict

**Functional where wired**, inconsistently applied elsewhere.
