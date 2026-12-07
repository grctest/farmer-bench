# Stage 2 — Trigger

Question: does the seeded draw add the published maximum and minimum uplift only on eligible
summer days?

Verdict: **Functional.**

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Probability | `HEAT_SPIKE_PROBABILITY = 0.05` (`src/farmbench/engine/weather.ts:218`) | source-verified |
| Draw (regime path) | `bernoulli(..., 'heat-spike', 0)` (`weather.ts:1357-1367`) | source-verified |
| Uplift (regime path) | `heatSpikeC = 5 + 4 * uniform(..., 'heat-spike', 1)`; `tMaxC += heatSpikeC`; `tMinC += heatSpikeC * 0.4` (`weather.ts:1368-1372`) | source-verified |
| Draw (regime-state path) | `weather.ts:1892-1907` (same formula) | source-verified |
| Season gate | `month >= 6 && month <= 8` (`weather.ts:1357-1359`, `:1892-1894`) | source-verified |
| Month mapping | `weatherMonthForRunDay` (`weather.ts:223-225`) → calendar month, crop year starts March 1 | source-verified |
| Path selection | exactly one of `applyClimateRegime` / `applyClimateRegimeState` per day (`weather.ts:1962-1977`) | source-verified |

## Per-stage trace

- Tool/schema: no tool input; purely seeded.
- Registration: inside the weather resolution used by settlement and forecast.
- Handler: the bernoulli and uniform draws use the `weather` stream keyed by day, so the
  spike is deterministic per seed/day.
- Engine mutation: the returned `DailyWeather` carries the uplifted `tMaxC`/`tMinC`.
- Night caller: all consumers that call `weatherForRunDay`/`weatherForStateRead` see it.
- Persisted state: weather is derived, not persisted; the seed is persisted.
- Observation: forecast shows the resulting temperatures.
- Ledger/NAV: indirect through crop/livestock/labour.
- Evidence class: source-verified.

## Notes

- Both regime application functions duplicate the same draw and uplift. Only one runs per
  path today, so there is no double count, but the duplication is fragile (F79-3).
- Expected frequency over 92 summer days at 5%/day is ~4.6 spike days per year.
