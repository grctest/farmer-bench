# Verification record — farm weather station

## Method

- Source-first static audit: design docs read first, then current source traced from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants.
- No `bun test`, no full check chain, no CI checks, and no live model provider were run.
- **Fixed-seed dispatcher probe: skipped.** No explicit operator authorization for a runtime probe was present in this run; runtime behavior was not re-probed. All conclusions are static file/symbol evidence. No dispatcher path is claimed to succeed at runtime.
- Committed artifacts (catalog JSON, reference reports) are treated as dated evidence, not proof that today's source behaves identically.
- No source, tests, catalog, config, or `lat.md/` docs were modified.

## Design docs read first (non-test, directly under `lat.md/`)

Focus docs: `land-water.md`, `information-programs.md` (Sensors and subscriptions), `weather.md` (Daily weather, Forecasts, Work windows), `catalog-domains.md` (Water, sensors, and contracts). Implementation map: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`. Also `error-model.md`, `invariants.md`, `scoring.md`, plus root `README.md` and `CHANGELOG.md`. Plans/deferred and `lat.md/tests/**`/`.cache/**` were not used to establish current status.

## Source files inspected

- `src/farmbench/engine/info-sensors.ts` — `SENSOR_CATALOG` (`:34-95`), `publishedSensorNoiseMultiplier` (`:101-105`), `sensorDefinition` (`:126-132`), `sensorAppliesToField` (`:135-144`), `createInstalledSensor` (`:147-171`), `activeSensors` (`:174-187`), `duplicateActiveSensor` (`:189-200`), `sensorNoiseMultiplier` (`:203-220`), `sensorKindsForFocus` (`:223-234`), `scoutingSensorMultiplier` (`:237-249`), `weatherSensorMultiplier` (`:252-257`), `sensorResidualCents` (`:272-284`).
- `src/farmbench/tools/registry/info-economy.ts` — `infoEconomyToolEntries` (`:271`); `buy_sensor` (`:272-426`) including id/quantity/field/duplicate/cap/cash/hours guards and the dual-seam write (`:399-410`); `get_sensors` (`:427-465`); `scout_field_visit` multiplier (`:679-688`); `submit_forecast`/`get_forecast_calibration` (`:1188-1406`).
- `src/farmbench/tools/registry/info-records.ts` — `toSensorState` (`:28-55`).
- `src/farmbench/tools/registry/info-common.ts` — `payCash` (`:55-82`).
- `src/farmbench/engine/sensor-irrigation.ts` — drift constants (`:39-93`), `advanceSensorDriftNight` (`:101-155`), `sensorExpired` (`:177-186`), `moistureNoiseMultiplier` (`:189-236`), `sensorIrrigationAdvice` (`:239-268`), `RECALIBRABLE_SENSOR_KINDS` (`:271-275`), `recalibrateSensor` (`:326-400`), `sensorRecalibrationAction` (`:420-440`).
- `src/farmbench/engine/machinery-system.ts` — Night caller `advanceSensorDriftNight` (`:682`, under `phase === 'night'` `:676-683`).
- `src/farmbench/tools/registry/machinery-repair.ts` — `repairToolEntries` (`:53`), `recalibrate_sensor` (`:649-733`); re-exported through `machinery.ts:1608`.
- `src/farmbench/tools/registry/info-advice.ts` — `weatherSensorMultiplier` import/use (`:15`, `:545-569`), `adviceObservation`/`publishedForecast` (`:598-608`).
- `src/farmbench/tools/registry/observe.ts` — `get_weather_forecast` (`:500-...`), sensor multiplier/tightening (`:540-572`).
- `src/farmbench/engine/imagery.ts` — `orderImagery` sensor multiplier (`:171-194`).
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — `schedule_irrigation` (`:294-343`).
- `src/farmbench/tools/registry/field-work.ts` — `scoutingSensorMultiplier` caller (`:49`, `:848-853`).
- `src/farmbench/tools/registry/info-value.ts` — sensor catalog + `enablingTool: buy_sensor` (`:174-179`).
- `src/farmbench/engine/scoring.ts` — `sensorCapitalCents` (`:361-381`), called at `:817`.
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` — `assertSensingMarketingWaterState`/`assertSensors` (`:71-113`).
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY` assembly (`:145`), `providerVisibleTools` (`:968`), `exportToolSchemas` (`:1157`), `availableToolsForState` (`:1054-1088`), `canonicalArgKeys`/`fallbackInputSchema`.
- `src/farmbench/tools/registry-types.ts` — `TOOL_ARG_ALIASES` (`:251-347`), `normalizeToolArgKeys` (`:354`).
- `src/farmbench/providers/prompt.ts` — `buildDayPrompt` (`:497`), observation build (`:527-540`).

## Evidence labels applied

- **source-verified**: every current claim in the stage documents and findings.
- **historical**: the prior folder's `README.md`/`stages.md`/`findings-and-fixes.md`/`verification.md` (F-01 and the two caveats), used only as leads and recorded under "Resolved since prior audit".
- **committed-artifact**: none relied on for a runtime claim; reference/catalog facts are cited only as dated context.
- **runtime-probed**: none.

## Limits

- No 365-day run proves terminal-state survival, repeatability or economics; technical support is source-verified, economic viability is not established.
- Forecast-band tightening, drift accrual and recalibration effects were traced through symbols, not measured; no seed-specific numeric outcome is asserted.
- The seed `'3'` / `standard` / default-opening / 365-day frame is the audit frame for any future evidence; it was recorded, not executed.

## Residual design notes (not findings)

These are true in current source but are consistent with the documented design and the prompt's "resolved" notes; they are recorded for transparency, not raised as defects:

1. Two sensor seams coexist: `info.sensors` (`InstalledSensor`, fixed catalog `noiseMultiplier`) drives the weather/forecast/imagery band, while `state.sensors` (`SensorState`, `drift`/`accuracy`) drives drift-aware irrigation advice and NAV. Night drift and recalibration therefore change irrigation advice, not the weather/forecast band. The WST-01 resolution makes both consume the same published catalog multiplier; this is the accepted scope, not an open gap.
2. `publishedForecastBand` (`observe-alerts.ts:2095-2112`) copies raw forecast bands into `get_observation` alerts without sensor tightening; the station's tightening is applied in the provider-visible `get_weather_forecast` tool (`observe.ts:540`) and weather-advice `publishedForecast` (`info-advice.ts:608`). Decision reach is through those tools, not the default alert band.
3. `sensorKindsForFocus('moisture')` includes `weather_station`, but its only live caller (`field-work.ts:848`) requests `pest`; moisture scouting realizes the station benefit through the inline list in `scout_field_visit` (`info-economy.ts:684`) and through `sensorIrrigationAdvice`. The branch is present and consistent, though not the path that delivers the station's moisture benefit.
4. `sensorResidualCents('weather_station')` = 65,000c is the fallback used when a catalog id is unknown (`scoring.ts:370`); known-id NAV uses `definition.costCents` directly (`:379`). Both give 65,000c, so residual = cost with no NAV mint.
