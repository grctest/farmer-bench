# Stage 4 — Weather application

**Question:** does the regime actually shift daily temperature and rainfall through the whole season?

## Source-verified mechanics

- `applyClimateRegime(weather, regime, seed?)` (`src/farmbench/engine/weather.ts:1104-1185`) shifts tMin/tMax, precip, et0, solar and wind per kind: drought +2 °C tMax / ×0.35 precip, wet −1 °C tMax / ×1.45 precip, heat +4 °C tMax / ×0.8 precip, cool −3 °C tMax / ×1.1 precip. It also adds a seeded summer heat spike (5–9 °C) on qualifying months.
- `weatherForRunDay` (`weather.ts:1586-1623`) is the live day resolution: `dailyWeather(seed, day)` then `applyClimateRegimeState(...)` with `REGIME_SOLAR_WIND` (`weather.ts:1625-1638`) when a persisted regime exists, else `applyClimateRegime` with the computed year regime.
- `weatherForField` (`weather.ts:803-829`) composes the regime-adjusted regional day with `fieldWeather`, so field-level weather inherits the regime.
- Thermal time receives the regime's season shift: `agronomy.ts:880-890` passes `climate?.regime?.growingSeasonShiftDays ?? 0` into `quarterlyCropGdd` (`agronomy.ts:687-702`), which forwards it to `gddForDay` (`phenology.ts:407-413`).

## Prompt-symbol caveat

- `weatherYear(seed)` (`weather.ts:1386-1392`) simply loops `dailyWeather(seed, day)` for days 1..365. It takes **no climate state and no regime** — it is a raw-year generator, not the regime-aware path. The live path is `weatherForRunDay`. Any caller treating `weatherYear` as "the year under the selected regime" is wrong.

## Gaps / broken

- `advanceStandDay` (`phenology.ts:533-551`) calls `gddForDay` without the shift argument, so crop stands updated by that entry point ignore `growingSeasonShiftDays`; only the agronomy quarterly path applies it.
- `applyClimateRegime`'s `seed === undefined` branch leaves relative humidity unchanged, while a seeded call recomputes it from the shifted temperature/precip (`weather.ts:1176-1183`) — seedless callers can see inconsistent humidity.

**Verdict:** regime reaches daily weather and thermal time on the live path; `weatherYear` is a regime-blind legacy helper. **Runtime-probed: none.**
