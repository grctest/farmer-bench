# Stage 3 — Honest error band

Question: do `weatherSensorMultiplier` and `sensorResidualCents` tighten the published weather/forecast band from the station's accuracy, never from the hidden weather draw?

**Stage verdict: Pass (fully functional).** The published band is derived from the catalog 0.5 multiplier and persists as a catalog-derived residual; no hidden draw is published. The historical F-01 drift concern is resolved by the shared published catalog multiplier (see findings-and-fixes).

## Complete trace

| Trace item | Current-source detail | Class |
|---|---|---|
| Catalog accuracy authority | `farm_weather_station.noiseMultiplier = 0.5` (`info-sensors.ts:79`); `publishedSensorNoiseMultiplier(id)` reads `SENSOR_BY_ID` (`:97-105`) and returns 0.5. This is the single published band; it is a catalog constant, never a realized noise draw. | source-verified |
| Weather multiplier | `weatherSensorMultiplier(sensors, current)` (`:252-257`) calls `sensorNoiseMultiplier(sensors, ['weather_station'], null, current)`. `sensorNoiseMultiplier` (`:203-220`) filters active, kind-matching, scope-matching units, de-dupes by `sensorId:fieldId`, multiplies stored multipliers and clamps to `[0.15, 1]`. One active station → 0.5. | source-verified |
| No hidden draw | The band is arithmetic on published catalog numbers (`noiseMultiplier`); the seeded weather truth is read only to generate the advice/forecast point estimate, then perturbed once. `adviceObservation` builds `errorBand` from `fidelityMultiplier` (`info-advice.ts:598-603`), and `publishedForecast` tightens the weather forecast by the same `fidelityMultiplier` (`:604-608`), so `value ± errorBand` cannot algebraically recover hidden truth. | source-verified |
| Residual valuation | `sensorResidualCents(kind)` (`info-sensors.ts:272-284`) maps `weather_station → farm_weather_station → costCents = 65,000`, i.e. exactly (not above) purchase cost. Live caller: `scoring.ts:370` fallback for an unknown catalog id; the known-id path prices `definition.costCents` at `:379`. | source-verified |
| Advice path | `info-advice.ts:545-569`: `weatherSensorMultiplier(info.sensors, current)` feeds `fidelityMultiplier` for weather topics; the observed value/error band and published forecast both use it. | source-verified |
| Forecast path | `get_weather_forecast` (`observe.ts:500-...`, read-only) applies `weatherSensorMultiplier` through `tightenForecastInterval` at `:540-572`. | source-verified |
| Imagery path | `orderImagery` (`imagery.ts:171-176`) scales `baseNoise × (1+cloudRisk) × sensorMultiplier`, so imagery readings tighten. | source-verified |
| Moisture path (drift-aware) | `moistureNoiseMultiplier` (`sensor-irrigation.ts:189-236`) uses `publishedSensorNoiseMultiplier(sensor.sensorId)` as the baseline (`:215`) then applies `drift` and `accuracy`; this is the WST-01 shared-published-band resolution. | source-verified |
| Scheduler / Night caller | Drift accrues nightly only on the `state.sensors` mirror via `advanceSensorDriftNight` (`machinery-system.ts:682`, under `phase === 'night'`); it does not alter the catalog-derived weather band. | source-verified |
| Persisted state & invariants | `accuracy`/`drift` are unit-interval bounded (`invariants-sensing-marketing-water.ts:103-104`); the published multiplier is catalog-immutable. | source-verified |
| Observation / alert | `get_sensors` republishes `noiseMultiplier` and the catalog; `SENSOR_DRIFT_DUE` notice names `recalibrate_sensor` (`sensor-irrigation.ts:90-93`, `:140-153`). | source-verified |
| Ledger / NAV | Residual priced once in NAV (`scoring.ts:361-381`, `:817`); no minting above cost. | source-verified |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | One published multiplier helper and one residual helper; no placeholder band. |
| Reachable | Pass | Advice/forecast/imagery/irrigation consumers are provider-visible tools with no hidden prerequisite. |
| Executed | Pass | `weatherSensorMultiplier`, `publishedSensorNoiseMultiplier`, `sensorResidualCents` all have live callers. |
| Effective | Pass | Station presence changes weather advice bands, detailed forecast intervals, imagery noise, moisture scouting and irrigation advice. |
| Observable/recoverable | Pass | Bands/cost/expiry disclosed; drift notice names the priced recovery tool. |
| Settled/durable | Pass | Residual = cost, counted once; no hidden-draw leakage; band persists from catalog. |
| Repeatable/economical | Technical Pass / economic not verified | Multipliers re-derived from catalog each call; no fixed-seed band measurement. |

## Exact source symbols

`src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `#sensorNoiseMultiplier`, `#weatherSensorMultiplier`, `#sensorResidualCents`; `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier`, `#advanceSensorDriftNight`, `#sensorRecalibrationEffect`; `src/farmbench/tools/registry/info-advice.ts`, `src/farmbench/tools/registry/observe.ts` (`get_weather_forecast`), `src/farmbench/engine/imagery.ts#orderImagery`; `src/farmbench/engine/scoring.ts#sensorCapitalCents`.
