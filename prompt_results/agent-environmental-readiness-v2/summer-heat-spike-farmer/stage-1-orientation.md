# Stage 1 — Orientation

The climate readout does not disclose the spike probability or uplift band before the hot day, and a plain forecast cannot see the spike at all; **source-verified**.

## Trace

- The probability is a private constant: `src/farmbench/engine/weather.ts:182` `const HEAT_SPIKE_PROBABILITY = 0.05` (not exported). The uplift `5 + 4*uniform(...)` (`:1177-1179`, `:1579-1581`) is inline, not a published band. `lat.md/weather.md` documents `DailyWeather`, regimes and forecasts but no summer spike probability or `+5..9 °C` band.
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1948-1976`) returns `regime`, `history`, `definition`, `lastUpdateYearIndex/Day` — no spike probability/band.
- `forecastWeatherWithConfidence` (`weather.ts:575-594`) wraps `forecastWeather` (`:502-561`), whose truth is `dailyWeather(seed, targetDay)` (`:535`) when no `fieldId` is given. `dailyWeather` does **not** apply the spike (spike lives in `applyClimateRegime`/`applyClimateRegimeState`). A field forecast uses `weatherForField` (`:536-543`), which can carry climate.

## Verdict

**Partial.** The agent can see a regime and a skill-limited forecast, but the probabilistic spike is invisible to the plain public forecast and its parameters are unpublished. See H-F1.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Climate readout does not publish spike probability/band (Medium). Open lens-level caveats: Medium Spike probability/band unpublished; plain forecast cannot see the spike (see findings-and-fixes.md).
