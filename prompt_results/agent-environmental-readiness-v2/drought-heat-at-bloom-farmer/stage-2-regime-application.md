# Stage 2 — Regime application

Does selecting a dry/hot regime actually change daily weather and nectar availability?

Verdict: **Engine-live but not agent-selectable.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Missing | No registered tool accepts a climate regime; grep for `apply_climate_regime` finds no tool entry. |
| Registration/availability | Internal only | `applyClimateRegime` called from `src/farmbench/engine/weather.ts:1964-1973`. |
| Handler | Live | `src/farmbench/engine/weather.ts:1309-1390`. |
| Engine mutation | Live | Drought: `precipMm *= 0.35`, `et0Mm *= 1.25`, `tMaxC += 2`; Heat: `tMaxC += 4`, `tMinC += 2`, `et0Mm *= 1.3` (`:1320-1343`). Humidity is recomputed from the modified temps/precip (`:1381-1388`). |
| Scheduler/Night caller | Live | `resolveWeatherForDay` every day (`src/farmbench/engine/weather.ts:1946-1977`). |
| Persisted state/invariants | Live | `state.climate.regime` drives `applyClimateRegimeState` (`:1871-1905`, `:1973-1977`). |
| Observation/alert | Live | `observe-views.ts:2877-2887`. |
| Ledger/NAV | Indirect | Through crop/apiary outcomes. |

## Per-stage trace

- The regime is drawn deterministically per crop year by `climateRegimeForYear` (`src/farmbench/engine/weather.ts:973-1014`) from the weather RNG stream, with a "whiplash-suppressed" multi-year sequence (`:1033-1045`).
- Fallback probabilities when no catalog is supplied: drought 12%, wet 12%, heat 10%, cool 11%, neutral 55% (`:1009-1013`).
- `applyClimateRegime` then mutates each day's `DailyWeather` and refreshes `relativeHumidityPct` via `relativeHumidityForDay` (`:1381-1388`).
- The bees system consumes this through `weatherForRunDay({ seed, climate, ... })` (`src/farmbench/engine/bees.ts:987-992`).

## Gap

- Because there is no tool, the persona's "select a dry/hot regime" is impossible; the agent can only react to the seeded regime. See [F34-01](findings-and-fixes.md). The underlying mutation is real, so the mechanic itself is not cosmetic.
