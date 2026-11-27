# Stage 2 — Regime and forecast read

**Verdict: EXPOSED and FUNCTIONAL; regime conditioning of wet/dry spells is incomplete.**

- The public `get_weather_forecast` tool (`src/farmbench/tools/registry/observe.ts:463-523`) calls `forecastWeatherWithConfidence` (`src/farmbench/engine/weather.ts:572-601`). The cited `src/farmbench/engine/forecastWeather.ts` is **absent** (confirmed by file scan), but the helper lives in `weather.ts`, so confidence forecasting is reachable — a stale citation, not a missing capability.
- Forecasts are truth-anchored: `forecastWeather` (`:499-569`) reads `dailyWeather` or `weatherForField` and adds horizon-scaled noise (`forecastErrorScale = 0.05 + 0.12h`, `:1395-1397`). Intervals are p10/p50/p90 central-80 bands (`:1400-1412`). The tool gives free callers coarsened bands and `weather_premium` subscribers detailed bands (`observe.ts:507-549`), so **confidence is functionally exposed** to a non-paying agent, just at lower resolution.
- `buildObservation` weather view publishes `isWetDay`, `pWetTomorrow`, `meteorologicalSeason` (`observe-views.ts:1460-1468`) — the Markov state an agent needs.
- **Gap (source-verified):** the forecast response carries point + confidence but no active Gamma `band`, `wetStreakDays` or `dryStreakDays` fields; `DailyWeather` has them (`weather.ts:394-400`), but `get_weather_forecast` returns only the forecast object (`observe.ts:515-549`). An agent cannot read which rain band is active from the tool surface.
- **Gap:** `get_climate` reports the regime but not the season-to-date precipitation gap; the two reads are not joined.

Design intent: `lat.md/weather.md#Forecasts`, `#Climate regimes`; `lat.md/tool-catalog.md#Info, compliance, and systems`.
