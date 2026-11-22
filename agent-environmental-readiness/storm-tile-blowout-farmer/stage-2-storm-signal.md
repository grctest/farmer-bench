# Stage 2 — Storm signal

The persona watches storm risk for blowout probability. The probability math exists and rain genuinely raises it, but the "storm" is rain-only in practice: the wind branch can never fire against the generator's 2–5 m/s wind, single-year rain rarely reaches the storm optimum, and no tool exposes the probability to the agent.

## What works

- `stormTileBlowoutProbability` (`src/farmbench/engine/tile-drainage.ts:347-387`) is real and calibrated in shape: storm intensity is `max(min(1, rain/25), min(1, max(0, wind-8)/12))` (`:362-365`), days with `rainMm < 10` and zero storm intensity return 0 (`:366`), and the base `tileBlowoutProbability` (`:295-340`, called at `:367`) scales with rain, slope, condition penalty, age and blocked outlet. The final probability is `base × (0.6 + intensity × 1.4)`, capped at 0.95 (`:386`).
- The agronomy tick passes live weather: `weatherForRunDay` (`src/farmbench/engine/weather.ts:956-971`) → `fieldWeather` (`:348-393`) → `localWeather.precipMm` / `windMs` at `src/farmbench/engine/agronomy.ts:551-556,584-586`, with slope derived from `field.soilClass` (`:565-569`). [[lat.md/weather#Field weather]]
- Rain is genuinely simulated and climate-regime aware: `dailyWeather` (`weather.ts:103-148`) produces a seeded wet-day amount, `fieldWeather` multiplies it by 0.8–1.2 (`:366,389-392`), and the wet regime multiplies by 1.45 (`:624-628`) when a regime is active. [[lat.md/weather#Daily weather]]
- Forecast reads expose rain and a wind interval (`weather.ts#WeatherForecast:60-68`), and `install_tile` is reachable as a phase-`*` tool with a full fallback schema (`src/farmbench/tools/registry/field-work.ts:872-921`; `input-schema-fallbacks.json` → `tools.install_tile`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **F-01 — the wind channel is dead on arrival.** `windMs = 2 + 3·uniform(...)` (`weather.ts:129,140`) yields 2–5 m/s, so `max(0, windMs − 8)/12` is always 0. The `windMs` field of the probability input (`tile-drainage.ts:349`), its validation (`:359-361`) and the wind term (`:364`) can never influence a blowout. The scenario's headline "wind and heavy rain" trigger is, in code, rain-only.
- **Storm intensity saturates far below 1 in a one-year run.** With monthly normals (April 80 mm, May 105, June 115 over 28–31 days; `weather.ts:72-89`) and `rainIntensity = 4(0.6+0.4u)/1.28 ≤ 3.125` (`:92,123-126`), hard daily ceilings are ~8.3/10.6/12.0 mm; `fieldWeather` can lift the local value ~20% and a multi-year wet regime by 1.45, but a single 365-day run stays neutral (`weather.ts:954-971`), so the `rainMm/25` term maxes near 0.56. `gammaPrecipMm` / `PRECIPITATION_GAMMA` (`src/farmbench/engine/calibrated-weather.ts`) are not used by `dailyWeather`.
- **No probability tool.** No tool calls `stormTileBlowoutProbability` or `tileBlowoutProbability` for the agent; the agent cannot ask "what is my blowout risk tomorrow?" It can only infer from a forecast rain number that has no documented mapping to the probability curve. [[lat.md/tool-catalog]]
- **The roll is deterministic but hidden.** `uniform(seed,'weather', yearIndex*365+day, 'tile-blowout:'+field.id, 0)` (`agronomy.ts:591-598`) fixes the outcome per seed/day/field; an agent cannot see it, and coverage cannot be reasoned about from the forecast.
- Blowouts can roll on frozen ground: the agronomy gate (`agronomy.ts:571-575`) checks only tile installed / not already blown / no pending repair, not soil temperature.

## How to fix

1. Generate storm winds that can cross 8 m/s on storm days (e.g. a gust term on the `weather.ops`/`weather` stream keyed to wet days) and keep `fieldWeather` passing wind through unchanged, so the wind branch of `stormTileBlowoutProbability` becomes reachable.
2. Use the calibrated wet-day generator (`gammaPrecipMm`) or retune `rainIntensity` so a one-year neutral run produces some ≥25 mm storm days; add a seed-1 assertion that a tiled field sees at least one high-intensity event.
3. Add a `get_drainage_risk` read tool that calls `stormTileBlowoutProbability` with state-derived tile condition, outlet, slope and next-day forecast, returning the numeric probability plus the enabling tools `install_tile` / `manage_water_ops`.

## Evidence

Source-verified: `tile-drainage.ts:295-340,347-387`; `agronomy.ts:551-598`; `weather.ts:72-92,103-148,348-393,608-635,956-971`; `field-work.ts:872-921`; `calibrated-weather.ts` (`PRECIPITATION_GAMMA`/`gammaPrecipMm` have no production caller). Runtime seeded probe unavailable (environment EIO), see folder README.
