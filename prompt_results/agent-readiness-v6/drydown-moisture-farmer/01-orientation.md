# Stage 1 — Orientation

**Gate verdict: functional in source.** Field and lot moisture truth, humidity, wet-holding clocks, and safe-storage thresholds are distinguishable before harvest through read-only, phase-`*` tools.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| `get_field_status` | Registered `observe` entry at `src/farmbench/tools/registry/observability.ts:458`; predicted harvest moisture rows call `predictedHarvestMoistureFor` (`src/farmbench/tools/registry/w3-read-tools.ts:132`) from `observability.ts:1029,1121` | source-verified |
| `get_storage_status` | `src/farmbench/tools/registry/observability.ts:226`; per-lot `preSaleStorageRiskView` at `:338` returns moisture, wet hours/limit, mycotoxin index, silo heating, next-day spoilage, sample suspicion and aeration equilibrium (`grainStorageRiskReadout`, `src/farmbench/engine/drying.ts:1340`) | source-verified |
| `get_inventory` | Registered in `observeToolEntries` at `src/farmbench/tools/registry/observe.ts:427` | source-verified |
| `get_weather_forecast` | Registered at `src/farmbench/tools/registry/observe.ts:506`; forecast truth from `forecastWeather`/`forecastWeatherWithConfidence` (documented in `lat.md/weather.md#Forecasts`) | source-verified |
| Wet-holding clock visibility | `grainStorageRiskReadout.status` distinguishes `unknown`/`dry_safe`/`wet_holding`/`wet_limit_exceeded`/`heating` (`drying.ts:1385-1394`); `WET_HOLDING_LIMIT` and `SILO_HEATING` alert mappings name `manage_storage` (`tests/unit/w3-observation.test.ts:25-26`) | source-verified |
| Aeration equilibrium read | `aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)` computed from today's weather in `get_storage_status` (`observability.ts:243-259`) | source-verified |
| Safe-storage thresholds | Catalog grain-handling profile `safe_storage_moisture_pct` read by `clearWetClockIfDry` (`drying.ts:119`) and `store_grain` (`tools/registry/storage.ts:2049`) | source-verified |
| Availability | All four are `observe` domain, phase `'*'`, read-only; no state prerequisite beyond the always-present farm | source-verified |

## Notes

- The prompt-named map files `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` do not exist in this tree (verified by glob). Intent was reconstructed from the remaining top-level `lat.md` documents plus `README.md`/`CHANGELOG.md`.
- Orientation cannot itself be "economical"; the economic verdict lives in stage 7.
