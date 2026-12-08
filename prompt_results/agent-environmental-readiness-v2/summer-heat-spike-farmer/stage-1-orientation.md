# Stage 1 — Orientation

Question: does the climate readout disclose the probability and band of a spike before the
hot day?

Verdict: **Functional** for the published band, with a Medium caveat: the disclosure is
climatological, and the public forecast temperature omits the spike entirely (F79-4, Low -> Medium;
NEW-01).

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Readout | `spikeProbabilityBand` (`src/farmbench/engine/observe-views.ts:456-463`, filled `:751-759`) | source-verified |
| Published values | `HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT = 5`, `_MIN_UPLIFT_C = 5`, `_MAX_UPLIFT_C = 9` (`observe-views.ts:472-474`) | source-verified |
| Active months | `activeMonths: [6, 7, 8]` (`observe-views.ts:755`) | source-verified |
| Basis text | `weather.ts#dailyWeather seeded heat-spike draw for crop-year months 6-8` (`observe-views.ts:756-757`) | source-verified |
| Enabling tool | `get_weather_forecast` (`observe-views.ts:758`) | source-verified |
| Actual draw | `HEAT_SPIKE_PROBABILITY = 0.05` (`src/farmbench/engine/weather.ts:218`) | source-verified |
| Forecast reach | `forecastWeather` reads `weatherForField`/`dailyWeather` truth (`weather.ts:553-638`) | source-verified |

## Per-stage trace

- Tool/schema: the environmental derived readout publishes probability, band and months.
- Registration: wired into the observation tail (`observe-views.ts:749-759`).
- Handler: static values; not per-day.
- Engine mutation: none (orientation).
- Night caller: n/a.
- Persisted state: n/a.
- Observation: the agent knows a spike is possible in months 6-8 (June-August under the
  March-1 crop year) and its size band before allocating.
- Ledger/NAV: n/a.
- Evidence class: source-verified.

## Notes

- The published probability/band are hard-coded literals in `observe-views.ts` rather than
  imported from `weather.ts`, so they can drift from the real draw (F79-1).
- The public forecast path does **not** resolve the spiked truth: `get_weather_forecast` calls
  `forecastWeatherWithConfidence` with no field and no catalog
  (`src/farmbench/tools/registry/observe.ts:551-556`), so `forecastWeather` reads raw
  `dailyWeather` (`weather.ts:597-598`), which has no heat spike. Only field/catalog callers go
  through `weatherForField` -> `weatherForRunDay`. There is also no explicit "heat spike" flag
  (F79-4, NEW-01). This corrects the earlier note that the forecast "will reflect an approaching
  spike".
