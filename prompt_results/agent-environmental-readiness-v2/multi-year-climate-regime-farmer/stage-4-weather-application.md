# Stage 4 — Weather application: does the regime shift daily temperature and rainfall?

Purpose: verify the baseline reaches daily weather across the whole season. **Verdict: the live path applies it; a named convenience API does not.**

## Design intent

`lat.md/weather.md#Weather and climate#Daily weather`:7 and `#Climate regimes`:37-41; `lat.md/tool-domains.md#Schema fallbacks`:47.

## Source verification

- `weather.ts:1586-1623` `weatherForRunDay` accepts climate/catalog/yearIndex and resolves the active regime; `weather.ts:1526-1535` applies `precipitationMultiplier`, `temperatureDeltaC` and `growingSeasonShiftDays` to the day's weather `[source-verified]`.
- `weather.ts:1386-1392` `weatherYear(seed)` still calls only `dailyWeather(seed, day)` for 365 days — no regime argument (H1) `[source-verified]`.
- `engine/systems.ts:169` creates the climate system with the loaded catalog so the live tick uses `weatherForRunDay` `[source-verified]`.

## What works

All live systems (climate tick, herd observation, settlement prices) use regime-aware daily weather; a wet year really rains more and a heat year really runs hotter.

## What is broken or missing for an AI agent

- **H1:** an agent or tool that plans from the prompt-named `weatherYear` helper gets neutral weather and will mis-plan a regime year `[source-verified]`.

## How to fix

Introduce `weatherYearFor(seed, climate, catalog)` over `weatherForRunDay` and deprecate `weatherYear`. See `findings-and-fixes.md` H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
