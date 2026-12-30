# Findings and fixes — farm weather station

Re-derived from the current tree on 2026-12-29 for `prompts/plan-prompt/sensor-02-farm-weather-station.md`.

Method: static source verification. Evidence class `source-verified` only — runtime behaviour was not re-probed. Seed 1, `realism_v1`, standard opening, 365-day horizon, `full` observability.

## Open findings

### WST-04 — Observation and day-prompt forecast bands ignore the station multiplier — **High**

- **Where:** `src/farmbench/engine/observe-views.ts` `forecastOutlook` (`:3435-3450`), per-field spray `forecastBand` (`:5847-5862`) and `weatherOutlook.band` (`:5940`); helpers `src/farmbench/engine/observe-alerts.ts#forecastBandDay` (`:2426`) and `#publishedForecastBand` (`:2406`).
- **What:** those three bands call `forecastWeatherWithConfidence` and publish the raw interval. `weatherSensorMultiplier` is imported only by `tools/registry/observe.ts`, `tools/registry/info-advice.ts`, `engine/imagery.ts` and `engine/observe.ts`'s `sensorCoverage` block. `observe-views.ts` does not import it and never calls `tightenForecastInterval`. The day prompt (`src/farmbench/providers/prompt.ts#buildDayPrompt`) renders this observation, so the surface the agent reads every round does not reflect the station's 0.5 multiplier, even though `info.sensorCoverage.weatherNoiseMultiplier` tells it the station is active. In contrast `get_weather_forecast` and `get_advice` do tighten by 0.5, so the same agent sees two inconsistent bands for the same forecast day.
- **Impact:** the station's advertised "improves weather advice" is materially misleading on the primary observation/prompt surface; the paid hardware has no effect on the default read path unless the agent explicitly calls the forecast tool.
- **Fix:**
  - Add a helper (e.g. `tightenBandBySensor(forecast, sensorMultiplier)` in `src/farmbench/engine/observe-alerts.ts`) and thread the persisted `infoNetwork.sensors` into the observation builder.
  - In `observe-views.ts`, wrap `forecastBandDay` calls at `:3441` and `:5847`, and the `publishedForecastBand(forecast)` at `:5940`, with `weatherSensorMultiplier(state.extendedSystems?.infoNetwork?.sensors, current)` via `tightenForecastInterval` (using a 0 floor for precipitation/et0/solar/wind), mirroring `tools/registry/observe.ts:633-663`.
  - Alternatively, have `forecastBandDay`/`publishedForecastBand` accept an optional `noiseMultiplier` parameter so `observe-alerts.ts` stays the single band authority.
- **Regression scenario (positive):** install a `farm_weather_station`; call `get_observation`; assert `weather.forecastOutlook[].tMaxC.p90 - tMaxC.p10` is strictly narrower than the same state with no station, and that it equals the explicit `get_weather_forecast` band for the same target day.
- **Regression scenario (negative):** with no station, the observation band equals the current (unmodified) values; an expired station reverts the band to the no-sensor width.

### WST-05 — Station drift never reaches a weather band while `recalibrate_sensor` is priced — **Medium**

- **Where:** `src/farmbench/engine/sensor-irrigation.ts#advanceSensorDriftNight` (`:106`), `#moistureNoiseMultiplier` (`:229`), `#recalibrateSensor` (`:355`); `src/farmbench/engine/info-sensors.ts#weatherSensorMultiplier` (`:252`); `src/farmbench/tools/registry/info-records.ts#toSensorState` (`:28`).
- **What:** Night accrues drift on `state.sensors` for `weather_station` and emits `SENSOR_DRIFT_DUE` naming `recalibrate_sensor`. `recalibrateSensor` charges 3,500¢ and writes `drift`/`accuracy` back to `state.sensors`. But `weatherSensorMultiplier` reads `extendedSystems.infoNetwork.sensors` (the `InstalledSensor` records, which have no `drift` field), so the weather forecast/advice/imagery bands never widen with age. Only the irrigation advice path (`moistureNoiseMultiplier`, via `sensorLive`) consumes station drift. The agent is therefore billed for a recovery that cannot affect the benefit it was told was drifting.
- **Fix:**
  - Either (a) read the sensing mirror `state.sensors` in `weatherSensorMultiplier` and apply the same `serviceNoise` curve as `moistureNoiseMultiplier` (factoring out a shared `sensorEffectiveNoise(sensor, published)` helper), or (b) stop accruing station drift and restrict `RECALIBRABLE_SENSOR_KINDS` to moisture devices, so the notice and price are not advertised for a path with no effect.
  - Whichever is chosen, fold the accuracy/drift adjustment into `publishedSensorNoiseMultiplier` consumers rather than duplicating two seams.
- **Regression scenario (positive):** a weather station with `drift: 1` produces a strictly wider `get_weather_forecast` band than a fresh one; `recalibrate_sensor` narrows it; `SENSOR_DRIFT_DUE` fires only for kinds whose band can change.
- **Regression scenario (negative):** a fresh station is unaffected by the change (multiplier 0.5); a non-recalibrable kind emits no drift notice; no double accrual when two Night ticks run on the same day.

### WST-06 — `sensorKindsForFocus('moisture')` vs `scout_field_visit` disagree — **Medium**

- **Where:** `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` (`:223-235`); `src/farmbench/tools/registry/info-economy.ts` `scout_field_visit` (`:760-766`); consumer `src/farmbench/tools/registry/field-work.ts#scout_field` (`:857`).
- **What:** `sensorKindsForFocus('moisture')` returns `['weather_station', 'soil_probe', 'field_sensor']`, but `scout_field_visit` inlines `focus === 'moisture' ? ['weather_station', 'soil_probe'] : ...` and drops `field_sensor`. Because `sensorKindsForFocus` is only consumed by `scoutingSensorMultiplier` (which is only called for `'pest'`), the advertised moisture mapping is never the live authority. A rain gauge (`kind: 'field_sensor'`) that the helper advertises for moisture does not tighten a moisture scouting visit.
- **Fix:** make `scout_field_visit` call `scoutingSensorMultiplier(info.sensors, focus, field.id, current)` (which delegates to `sensorKindsForFocus`) instead of the inline ternary, and add a unit test pinning the mapping for each focus.
- **Regression scenario (positive):** a rain gauge installed on field `f1` tightens a `scout_field_visit(focus: 'moisture')` read; a station does too.
- **Regression scenario (negative):** a `market_terminal` never tightens a moisture visit; `'nutrient'` uses only `soil_probe`; `'pest'` uses only `field_sensor`.

### WST-07 — `buy_sensor` echoes the caller's `fieldId` for a farm-wide device — **Low**

- **Where:** `src/farmbench/tools/registry/info-economy.ts` `buy_sensor` response (`:416`), plus `src/farmbench/engine/info-sensors.ts#createInstalledSensor` (`:147-171`).
- **What:** `fieldScope` is correctly forced to `null` for a farm-wide device (`:332`), and both persisted records store `fieldId: null`. The response field at `:416` is `fieldId: fieldId.length === 0 ? null : fieldId` — it echoes the caller's value instead of the persisted `fieldScope`. An agent buying a station while passing a field id receives `fieldId: "f1"` in the response even though `installed[0].fieldId` is `null`. `createInstalledSensor` also preserves a caller-supplied `fieldId` for a farm-wide device if called directly (tests only cover `buy_sensor`).
- **Fix:** return `fieldId: fieldScope` in the `buy_sensor` data payload; in `createInstalledSensor`, coerce `fieldId` to `null` when `sensor.coverageAcres === null` and assert it in `assertSensors`.
- **Regression scenario (positive):** buying `farm_weather_station` with `fieldId: f1` returns `fieldId: null`, stores `fieldId: null`, and still resolves to one farm-wide unit.
- **Regression scenario (negative):** buying a `rain_gauge` with `fieldId: f1` still returns and stores `f1`; a farm-wide second purchase is still `DUPLICATE_SENSOR`.

### WST-08 — `get_sensors` advertises a per-focus multiplier it never returns; `residualBySensorId` is not a residual — **Low**

- **Where:** `src/farmbench/tools/registry/info-economy.ts` `get_sensors` description (`:434-436`) and payload (`:441-462`).
- **What:** the description promises "plus the current observation-noise multiplier by focus", but the handler returns `sensors`, `expired`, `catalogue`, `catalogAuthority` and `residualBySensorId` only. `residualBySensorId` is keyed by the installation id (`SEN-...`) and reports the full catalog `costCents`, not a residual after remaining lifetime. This makes the array-priced station look worth 65,000¢ at any age and offers no per-focus figure to an agent choosing hardware.
- **Fix:** add `noiseMultiplierByFocus` built from `sensorKindsForFocus` × `weatherSensorMultiplier`/`scoutingSensorMultiplier`, or remove the claim from the description. Replace `residualBySensorId` with `residualBySensorId: { [sensor.sensorId]: sensorResidualCents(sensor.kind) }` (or `residualCents` per active sensor as `costCents` while live) and label it clearly.
- **Regression scenario (positive):** `get_sensors` after a station purchase returns a `weather` focus multiplier of 0.5 and a residual entry keyed by `farm_weather_station` with 65,000¢.
- **Regression scenario (negative):** with no hardware, `get_sensors` still returns the full catalog and no fabricated installed rows; an expired device appears only under `expired`.

### WST-09 — `buy_sensor` schema rejects the bare `sensor` / `field` aliases the handler reads — **Low**

- **Where:** `src/farmbench/tools/registry/info-economy.ts` `buy_sensor` (`:282-284`, `:304`); generated schema in `src/farmbench/tools/registry.ts#fallbackInputSchema` (`:449`) and `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`:259`).
- **What:** the handler calls `stringArgAny(input, 'sensorId', 'sensor', 'sensor_id')` and `stringArgAny(input, 'fieldId', 'field', 'field_id')`, but the generated closed schema admits `sensorId`/`sensor_id` and `fieldId`/`field_id` only (no bare `sensor`/`field`). Those are undocumented handler-only aliases, so an agent using the shorter form receives `VALIDATION_ERROR` even though the handler would accept it.
- **Fix:** either add `sensor`/`field` to the accepted surface (aliases in the fallback table) or stop reading them in the handler; keep one spelling.
- **Regression scenario (positive):** `buy_sensor({ sensor: 'farm_weather_station' })` and `{ sensor_id: ... }` both return OK and charge once.
- **Regression scenario (negative):** an unknown `{ sensor: 'gold_station' }` returns `UNKNOWN_ID` (not a silent purchase); no alias bypasses the duplicate guard.

## Resolved in current source (checked, not open)

- **WST-01 (resolved):** `publishedSensorNoiseMultiplier` (`info-sensors.ts:101`) is the shared published band, consumed at `sensor-irrigation.ts:241`.
- **WST-02/WST-03 (partly resolved):** the station multiplier is live in `get_advice`, `get_weather_forecast` and `imagery`; `sensorResidualCents` prices the station at or below catalog cost. The observation-band part of the claim fails (WST-04) and the drift-to-band part fails (WST-05).
- **Farm-wide demotion (resolved):** `fieldScope` is `null` for `coverageAcres === null` (`info-economy.ts:332`); pinned by `tests/duplicate-installs.test.ts` ("a farm-wide device bought with a field id stays farm-wide").
- **`recalibrate_sensor` registration (resolved):** the tool is live (order 46.75, `machinery-repair.ts:652`, spread at `machinery.ts:1729`).

## Adjacent not-in-scope notes

- `sensorResidualCents`'s mapping still maps `soil_moisture` and `field_sensor` to `rain_gauge` and `imagery` to `market_terminal` (`info-sensors.ts:274-280`). This does not affect the weather station (`weather_station → farm_weather_station` is correct), so it is recorded here only for the next sensor audit.
- The 3,650-day station has no depreciation curve; NAV carries full 65,000¢ while live (`scoring.ts:389-406`). That is deliberate ("at or below cost"), so this is an economics note, not a finding.

