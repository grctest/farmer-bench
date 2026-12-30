# Farm weather station (`farm_weather_station` installed sensor) — FarmBench individual-entity audit

Audit of the `farm_weather_station` installed-sensor entity, re-derived from current source on 2026-12-29 (source-only pass; no fixed-seed dispatcher probe was executed).

## Verdict

**Partially functional** — the catalog → purchase → farm-wide install → accuracy-derived band → decision reach → once-only settlement chain exists, is exposed and is reachable, but two advertised seams are incomplete: the station multiplier is not applied to the forecast bands published inside `get_observation`/the day prompt (only to the explicit `get_weather_forecast`/advice/imagery paths), and station drift is accrued and priced for recalibration without ever widening a weather band.

- **Technical support:** the acquisition, binding, duplicate guard, band computation, persistence and NAV residual resolve in source. The remaining gaps are partial band coverage on the observation surface, the dual `info.sensors` / `state.sensors` seam, and two helper/schema drifts (below).
- **Economic result:** not re-probed. Source-only: the station costs 65,000¢ and 4 owner-hours, is carried at full catalog cost in NAV while live (so the purchase is NAV-neutral until expiry), and halves the forecast interval on the explicit forecast/advice/imagery paths. No fixed-seed 365-day economic result was established.

## Evidence basis

| Parameter | Value |
|---|---|
| Seed | 1 (declared; no runtime evidence claimed) |
| Ruleset | `realism_v1` |
| Opening scenario | standard opening (`src/farmbench/engine/scenario.ts`), 365-day horizon |
| Observability | `full` (default) |
| Evidence classes | `source-verified` for every material claim; arithmetic is source-derived; no `runtime-probed` claims |

## Report contents

- [stages.md](stages.md) — stage-by-stage gate summary and evidence matrix
- [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md)
- [stage-2-farm-wide-binding.md](stage-2-farm-wide-binding.md)
- [stage-3-honest-error-band.md](stage-3-honest-error-band.md)
- [stage-4-decision-reach.md](stage-4-decision-reach.md)
- [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Headline findings

| ID | Severity | Finding |
|---|---|---|
| WST-04 | High | `get_observation` and the day prompt publish forecast bands from `forecastBandDay`/`publishedForecastBand` with no `weatherSensorMultiplier`, so the primary decision surface ignores the station |
| WST-05 | Medium | Station drift accrues nightly and `recalibrate_sensor` is priced, but `weatherSensorMultiplier` reads the drift-less `InstalledSensor` seam, so station drift never widens a weather/forecast band |
| WST-06 | Medium | `scout_field_visit` inlines its own moisture sensor-kind list and drops `field_sensor`, disagreeing with `sensorKindsForFocus('moisture')` |
| WST-07 | Low | `buy_sensor` echoes the caller's `fieldId` in the response for a farm-wide device although the persisted scope is `null` |
| WST-08 | Low | `get_sensors` advertises a per-focus noise multiplier it never returns; `residualBySensorId` is full catalog cost keyed by install id, not residual |
| WST-09 | Low | `buy_sensor` handler accepts bare `sensor`/`field` aliases that the generated closed schema rejects |

## Resolved in current source (not re-reported as open)

- **WST-01 (resolved):** `publishedSensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:101`) is the single published band and is consumed by `moistureNoiseMultiplier` in `src/farmbench/engine/sensor-irrigation.ts:241`.
- **Residual pricing (resolved):** `sensorResidualCents('weather_station')` returns the `farm_weather_station` catalog cost (65,000¢) and `sensorCapitalCents` (`src/farmbench/engine/scoring.ts:389`) never values a sensor above catalog cost.
- **Farm-wide binding (resolved):** `buy_sensor` sets `fieldScope = null` for `coverageAcres === null` (`src/farmbench/tools/registry/info-economy.ts:332`), so a station bought with a field id stays farm-wide (`tests/duplicate-installs.test.ts`).
- **`recalibrate_sensor` registration (resolved):** the tool is registered (`src/farmbench/tools/registry/machinery-repair.ts:652`, order 46.75, pulled in through `machineryToolEntries` at `machinery.ts:1729` → `TOOL_REGISTRY`), so the prior "not registered" caveat is stale. The drift-to-weather-band gap remains (WST-05).
