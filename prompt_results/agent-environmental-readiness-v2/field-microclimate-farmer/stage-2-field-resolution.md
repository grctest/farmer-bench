# Stage 2 — Field resolution

**Verdict: Regional -> field path is real; cell path drops the profile.**

## Design intent

`lat.md/weather.md#Field weather` expects a regional forecast to resolve to field-level weather via each field's location and profile.

## What works

- [source-verified] `fieldWeather` (`weather.ts`) and `weatherForField` apply the resolved profile; `agronomy-field-weather.ts:94-104` resolves `fieldWeatherProfileForField(field)` and applies frost/elevation for settlement; `grid-tick.ts:845-851` passes the profile into `weatherForField` for local conditions.

## What is broken or missing for the agent

- [source-verified] `cellWeatherInputs` (`spatial/weather-field.ts:156-171`) is a pure delta applier (precip factor, temp delta) with no profile input; `standardCellWeatherFor` (`:193-251`) resolves only `fieldLocationFromId` (`:224`). Frost pocket, elevation, hail multiplier and drydown are absent from the cell path even though the field path applies them (M3).

## How to fix

- Accept `FieldWeatherProfile` in `StandardCellWeatherInput`, resolve it via `fieldWeatherProfileForField`, and apply elevation/frost offset to `tempDeltaC` and hail multiplier to the swath factor before `cellWeatherInputs`.

## Renewal (current source)

Stage is split: the field path (`fieldWeather`, `agronomy-field-weather.ts:94-104`) applies the resolved profile, but `cellWeatherInputs` (`spatial/weather-field.ts:156-171`) and `standardCellWeatherFor` still ignore it (F1).
