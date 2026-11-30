# Stage 2 — Humidity signal

**Verdict: Functional.**

## Design intent

`lat.md/weather.md#Daily weather` expects a real relative humidity distinct from the neutral reference (`NEUTRAL_RELATIVE_HUMIDITY_PCT`) and variable by seed/day.

## What works

- [source-verified] `relativeHumidityForDay(seed, day, weather)` (`engine/weather.ts:416-444`) derives RH from mean temperature, diurnal range, precipitation and a seeded `weather` stream anomaly, clamped to 30–98%; `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:90`) is used only as a drydown reference / fallback.
- [runtime-probed] Seed 1 daily RH spans 46.6–86.8% across the 365 days — clearly non-neutral and variable.
- [source-verified] `dailyWeather` writes `relativeHumidityPct` (`weather.ts:392`), and `fieldWeather` carries it into field-level reads.

## What is broken or missing for the agent

- [source-verified] The regime-aware live path (`weatherForRunDay`) and the raw `dailyWeather` path coexist; a heat/drought regime shifts temperature but `dailyWeather`-derived RH is not itself regime-adjusted. This is the narrow residue of Y-04 (main observation path already fixed to use `weatherForRunDay`).

## How to fix

- Route every RH consumer through `weatherForRunDay({ seed, climate, yearIndex, day })` and keep `dailyWeather` as the unconditioned generator only.

## Renewal (current source)

Stage is functional: `relativeHumidityForDay` (`weather.ts:416-444`) is non-neutral and seeded-variable, `dailyWeather` writes `relativeHumidityPct`, and observation uses `weatherForRunDay` regime-aware weather. The residual regime-blind path is the greenhouse module (F2), not the humidity signal itself.
