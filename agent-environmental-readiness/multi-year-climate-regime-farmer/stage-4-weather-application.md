# Stage 4 — Weather application

The pivotal question: once a regime exists, does it actually shift temperature and rainfall across the whole season, and can the agent rely on that shift? A persisted regime genuinely reaches daily weather through the agronomy/weather resolution path — but the live application function drops effects that the fallback path has, and neither path does anything in the scored single year.

## What works

- `applyClimateRegime` (`src/farmbench/engine/weather.ts#applyClimateRegime:609-655`) applies a regime switch to one day's weather: drought +0.5/+2 °C, 0.35× precip, 1.25× et0 (`:618-624`); wet +0.5/−1 °C, 1.45× precip, 0.9× et0 (`:625-630`); heat +2/+4 °C, 0.8× precip, 1.3× et0 (`:631-637`); cool −2/−3 °C, 1.1× precip, 0.85× et0 (`:638-644`); neutral unchanged (`:642`). [[lat.md/weather#Climate regimes]]
- `applyClimateRegimeState` (`weather.ts#applyClimateRegimeState:923-947`) is the live persisted-state path: it severity-scales `temperatureDeltaC` and `precipitationMultiplier` (`appliedDelta`, `appliedPrecip`, `:935-936`) and returns rounded tMin/tMax/precip (`:937-945`), defaulting missing fields to neutral.
- `weatherForRunDay` (`weather.ts#weatherForRunDay:949-971`) is the single resolution point: a persisted `climate.regime` wins (`:963-970`), otherwise the per-year `climateRegimeForYear` fallback applies. Agronomy passes `climate`, `yearIndex` and `day` into it (`src/farmbench/engine/agronomy.ts:515-520`), so the regime does reach GDD, soil-water and yield in years where it exists. Livestock, livestock-tick, bees and scouting pass `climate: state.climate` into the same helper (`livestock.ts:336`, `livestock-tick.ts:362`, `bees.ts:616`, `scouting.ts:104`).
- Daily weather is seeded and bounded (`weather.ts#dailyWeather:103-148`, `validateDailyWeather`), and the climate tick runs before scheduler/agronomy (`tick.ts#CANONICAL_SYSTEM_ORDER:19-32`).

## What is broken or missing for an AI agent

- **F-01 — inert in the scored year.** In a one-year run `weatherForRunDay` sees `input.climate?.regime === undefined` and calls `applyClimateRegime(regional, climateRegimeForYear(seed, 0))` (`weather.ts:964-968`), which is `neutral` by `:410`. No daily temperature or precipitation in any published 365-day result reflects a regime.
- **F-05 — two divergent application implementations.** The fallback `applyClimateRegime` (`:609-655`) adjusts `et0Mm`; the live `applyClimateRegimeState` (`:923-947`) does **not** touch `et0Mm`, `solarMj`, or `windMs`. Whichever path a subsystem picks, the physics differs — a duplicate-code seam rather than one canonical fold. The documented [[lat.md/weather#Daily weather]] "persistent climate regime shifts baseline weather" is only partially true for the live path.
- **F-05 — the season-baseline shift does not exist.** `growingSeasonShiftDays` is part of `ClimateRegimeState` (`src/farmbench/engine/state/advanced-systems-state.ts:247`), is read from the catalog into the shape (`weather.ts:514`), is stored in the persisted record (`:545`), and is even an accepted key of `applyClimateRegimeState`'s input (`:928`) — but no function reads it. Grep across `src/` finds it only at `weather.ts:454,463,470,477,484,491,514,545,928` and `advanced-systems-state.ts:247`. The persona's core "shift the season baseline / choose planting dates around it" mechanic is a stored-but-unused number.
- **F-03 — no persistence in the weather generator.** Both application functions multiply an i.i.d. monthly-normal day (`weather.ts:126`, `RAIN_INTENSITY_MEAN` at `:92`); the wet/dry Markov and Gamma amount tables (`calibrated-weather.ts:112-172`) are unwired, so a "wet regime" is a scalar multiplier on the same rain process, not a coherent multi-year spell.
- `applyClimateRegime` fallback is also catalog-blind: `weatherForRunDay` calls `climateRegimeForYear` without the catalog (`:967`), so even a year ≥1 with no persisted state would use the hardcoded 0.12/0.24/0.34/0.45 thresholds (`weather.ts:422-425`) rather than `regimes.json`.

## How to fix

1. Collapse to one application function: move the full switch effects into `applyClimateRegimeState` (or have `applyClimateRegime` accept a severity), include `et0Mm`, `solarMj` and `windMs`, and have `weatherForRunDay` pass the catalog into the fallback call so both paths use the same regime data.
2. Implement the season-baseline shift: make `growingSeasonShiftDays` adjust `gddForDay`/`phenology` or the effective planting-window date in `createAgronomySystem`, and publish the shifted window through `get_field_status`/`get_crop_guide` so the agent can plan against it.
3. Feed wet-day amounts from `gammaPrecipMm` and day-to-day wet/dry state from `wetProbability` inside `dailyWeather` so a wet regime changes the *distribution*, not just the mean (see F-03).
4. Add a seeded counterfactual test: same seed, regime forced to neutral vs wet, assert a strictly different seasonal GDD/precip total and a different harvested yield.

## Evidence

Source-verified: `weather.ts:92,103-148,609-655,923-971,454-491,514,545,928`; `agronomy.ts:504-520`; `livestock.ts:336`; `livestock-tick.ts:362`; `bees.ts:616`; `scouting.ts:104`; `advanced-systems-state.ts:247`; `tick.ts:19-32`; `calibrated-weather.ts:112-172`. Runtime seeded probe unavailable (environment EIO), see folder README.
