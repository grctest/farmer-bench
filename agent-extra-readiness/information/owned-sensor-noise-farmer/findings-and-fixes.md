# Findings and fixes — owned-sensor-noise farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) and/or a fixed-seed `--seed 1` dispatcher/script probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and reproducible from [`probes/`](probes/).

---

## F1 — Critical: buying a sensor mints NAV because the residual table is priced from a different catalog than `buy_sensor` debits

**File/symbol:** `src/farmbench/engine/scoring.ts#SENSOR_RESIDUAL_CENTS:113-123` and `#sensorCapitalCents:142-148` (line 145 credits `SENSOR_RESIDUAL_CENTS[sensor.kind]` for each active `state.sensors` row). The table mirrors `src/farmbench/catalog/data/sensors/sensors.json` costs (45,000 / 180,000 / 220,000¢), while the debit in `src/farmbench/tools/registry/info-economy.ts#buy_sensor:307-337` uses `SENSOR_CATALOG` prices from `src/farmbench/engine/info-sensors.ts:34-95` (18,000 / 24,000 / 42,000 / 65,000 / 12,000¢).

**Live-caller chain:** `sensorCapitalCents:211` ← `collectRawSums:174-219` ← `computeNav:322-327` and `forcedLiquidationBreakdown:474` ← `scoreFarmRun:436-471`; snapshots use `navSnapshot` (`src/farmbench/engine/facade.ts:299`). NAV basis is holding for non-bankrupt runs (`scoring.ts:433-460`), with the sensor haircut 0.5 at `:355`.

**`--seed 1` probe:** `probe-nav-mint.ts` bought one of each sensor in a fresh run and observed holding NAV deltas of +27,000¢ (rain_gauge), +21,000¢ (soil probe), +178,000¢ (yield monitor), +115,000¢ (weather station), +38,000¢ (market terminal) — every one positive. `probe-settlement.ts`: terminal profit `-857,876¢` (no buy) vs `-721,876¢` (buy), a +136,000¢ gain equal to `225,000¢ sensor bucket − 89,000¢ cash spent`. With `MAX_SENSORS = 40` (`info-economy.ts:94`) and quantity up to 10, this is a repeatable score exploit.

**Impact:** violates `lat.md/design-decisions.md#Gameability resistance` ("remove free wins") and corrupts the NAV single source of truth in `lat.md/scoring.md#NAV and outcomes`. A profit-maximizing agent buys sensors for book value, not fidelity.

**Fix:** (1) make the residual a documented fraction (≤ 1) of the *actual purchase cost*: store `costCents` on `SensorState` in `toSensorState` (`src/farmbench/tools/registry/info-records.ts:27-50`) and compute `sensorCapitalCents` from `sensor.costCents` with a constant `SENSOR_RESIDUAL_FRACTION = 0.5`, deleting `SENSOR_RESIDUAL_CENTS`. (2) Alternatively make `buy_sensor` source its price from the same validated catalog used for residuals (see F2). (3) Add an invariant/test that `sensorCapitalCents(state) <= sum(sensor.costCents)` and that buying any sensor does not increase holding NAV by more than 0.

---

## F2 — High: two disconnected sensor catalogs; the loaded, validated one never reaches purchase, fidelity, or NAV

**File/symbol:** the hardcoded `SENSOR_CATALOG` (`src/farmbench/engine/info-sensors.ts:34-95`, 5 entries, prices 12,000–65,000¢, kinds `field_sensor`/`soil_probe`/`weather_station`/`market_terminal`) versus the JSON catalog `src/farmbench/catalog/data/sensors/sensors.json` (3 entries, costs 45,000–220,000¢, kinds `soil_moisture`/`weather_station`/`yield_monitor`) loaded by `src/farmbench/catalog/sensors.ts#loadSensorCatalog:9-13`.

**Live-caller chain:** `loadSensorCatalog` ← `src/farmbench/catalog/loader.ts:64,230` (bundle assembly) and `src/farmbench/public/catalog.ts:133`; bundle rows are only validated/hashed (`loader.ts:305,355,382,554-558`). `catalogSystemOptions` (`src/farmbench/engine/systems.ts:68-90`) does not pass sensors to any tick system. No engine, tool, or scoring file reads `bundle.sensors` to price a purchase or compute fidelity. The live purchase/fidelity path uses only the hardcoded `SENSOR_CATALOG` (`info-economy.ts:13,119,246-264; info-sensors.ts:102,125`).

**`--seed 1` probe:** `get_sensors` exposes the 5-entry hardcoded catalog; the JSON catalog has 3 entries with different prices/kinds. The NAV residual table silently matches the JSON costs (F1), proving the two sources were never reconciled.

**Impact:** `lat.md/catalog-domains.md#Water, sensors, and contracts` promises `loadSensorCatalog` loads hardware, and `lat.md/catalog.md#Catalog bundle` promises every run starts from hashed data — but sensor economics bypass the bundle entirely, so catalog edits cannot change what an agent buys or what its sensor is worth. This is the root cause of F1 and F7.

**Fix:** (1) have `buy_sensor` read `run.catalog.sensors` (pass the catalog through `ToolSession`/context) and build `InstalledSensor`/`SensorState` from `cost_cents`, `accuracy_pct`, `noise_pct`, `outage_probability_pct` and `coverage_acres`; (2) derive `SENSOR_RESIDUAL_CENTS`/fraction from the same rows; (3) delete the hardcoded duplicate after mapping its 5 ids (add `rain_gauge`/`market_terminal` rows to JSON) and add a `catalog check` cross-ref that purchase cost == NAV residual basis.

---

## F3 — High: the published `noiseMultiplier` never reaches `sensorIrrigationAdvice`; a separate weaker multiplier does

**File/symbol:** `src/farmbench/tools/registry/info-records.ts#toSensorState:27-50` maps `InstalledSensor.noiseMultiplier` to `SensorState.accuracy = 1 - noiseMultiplier` (line 46). `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier:31-61` then computes `Math.max(0.2, Math.min(1, 1.2 - accuracy + drift))` (`:56-58`), which `sensorIrrigationAdvice:64-94` uses at `:70`. `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier:161-174` — the helper the docs name — is not in this chain.

**Live-caller chain:** `sensorIrrigationAdvice` has exactly one caller, `src/farmbench/tools/registry/crop-animal-expansion.ts:248` (`schedule_irrigation`). `sensorNoiseMultiplier` callers are `info-economy.ts:572,808`, `field-work.ts:547`, `observe.ts:448`, `info-advice.ts:153,155`, and the wrapper helpers at `info-sensors.ts:195,208,216` — none reaches `sensorIrrigationAdvice`. Grep confirms there is no link.

**`--seed 1` probe:** `buy_sensor` returns `noiseMultiplier: 0.62` for the soil probe; the same advice call reports `noiseMultiplier: 0.82`, `observedMoistureMm 151.3 → 149.3`, `advisedMm 0 → 1`, and a work order is created. A direct helper contrast with the same seed/day/field (no sensors vs an active probe) reproduces 151.3 vs 149.3, so the difference is noise, not RNG index.

**Impact:** the agent is told 0.62 and reasons about a 38% error cut, while the engine applies 0.82 (18% cut). `lat.md/land-water.md#Farm utilities`'s "error shrinks when an active soil probe is installed" is true, but `lat.md/information-programs.md#Sensors and subscriptions`'s `sensorNoiseMultiplier` is not the fidelity contract the advice honors.

**Fix:** (1) make `sensorIrrigationAdvice` accept the kind-filtered `sensorNoiseMultiplier` from `info-sensors.ts` (reuse `sensorKindsForFocus('moisture')`) instead of `moistureNoiseMultiplier`, and pass `info.sensors` from `schedule_irrigation`; (2) delete `moistureNoiseMultiplier` and the `accuracy = 1 - noiseMultiplier` conversion, or (3) if the dual state is retained, have `toSensorState` store `noiseMultiplier` verbatim and set `accuracy = 1 - noiseMultiplier` only for the JSON-catalog fields, then publish the effective 0.82 in `buy_sensor`/`get_sensors` and update `lat.md/land-water.md#Farm utilities` with the real formula.

---

## F4 — Medium: `get_sensors` advertises a computed noise multiplier it never returns

**File/symbol:** `src/farmbench/tools/registry/info-economy.ts#get_sensors:368-388`; description at `:373` says "plus the current observation-noise multiplier by focus," but the returned `data` at `:377-386` contains only `sensors`, `expired`, `catalogue`.

**Live-caller chain:** registered in `infoEconomyToolEntries` (`info-economy.ts:366-390`) → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:44,119`) → dispatcher `invokeToolCore`. The computed multipliers exist in live helpers (`sensorNoiseMultiplier`, `weatherSensorMultiplier`, `marketSensorMultiplier`) but are not called here.

**`--seed 1` probe:** `get_sensors` → `ok:true`, `dataKeys:['catalogue','expired','sensors']`, `activeCount:5` after both purchases; no multiplier field.

**Impact:** orientation is misleading — an agent cannot ask "how much did my probe tighten moisture reads?" through the obvious tool, while `get_value_of_information` (`info-value.ts:67-109`) is explicitly "descriptive only."

**Fix:** add `noiseMultipliers: { scoutingByFocus: Record<ScoutingFocus, number>, weather: number, market: number, irrigationMoisture: number }` to `get_sensors`, computed via `sensorKindsForFocus`, `weatherSensorMultiplier`, `marketSensorMultiplier`, and the chosen irrigation helper; add `// @lat:` backlink to `lat.md/information-programs.md#Sensors and subscriptions`.

---

## F5 — Medium: the agent's status view surfaces neither owned sensors nor the sensor NAV line

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` and the `Observation` shape (`:620`); no `sensors`, `sensorCapitalCents`, or `forecast` field is populated. `src/farmbench/engine/scoring.ts#sensorCapitalCents` is reachable only through direct `computeNav` calls, not through the observation.

**Live-caller chain:** `buildObservation` ← `src/farmbench/tools/registry/observe.ts:256-272` (`get_observation`) ← dispatcher; also used by the provider prompt loop (`lat.md/tools.md#Observations`). `finance.navCents` is present but the sensor bucket is not itemized.

**`--seed 1` probe:** `get_observation` → `ok:true`; `hasSensorsKey:false`, `hasSensorCapitalKey:false`, `hasForecastKey:false`; `finance` contains only `cashCents`, `debtCents`, `navCents`, `operatingLineCents`. Before and after purchase the observation key set is identical.

**Impact:** an agent driving a 365-day season through tool calls cannot see that its purchase registered, what it cost in NAV terms, or that its forecast bands tightened, without issuing three separate specialized reads. This weakens the "status view" contract in `lat.md/tools.md#Observations`.

**Fix:** add `sensors: { active: InstalledSensor[], noiseByFocus: {...}, capitalCents: number }` to `Observation`, sourced from `readInfo(state).sensors`, the F4 helpers, and `computeNav(state).sensors`; golden fixtures will need regeneration per `lat.md/testing.md#Golden runs`.

---

## F6 — Medium: `forecastWeatherWithConfidence` has no sensor input; band narrowing lives only in the tool wrapper

**File/symbol:** `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence:495-523` — `confidence` half-widths are `forecastErrorScale(horizonDays) * {5,20,30}`, with no sensor/multiplier parameter (arity 3; 4th `issuedDay` has a default). Narrowing is done in `src/farmbench/tools/registry/observe.ts#get_weather_forecast:448-484` via `weatherSensorMultiplier` and the local `tighten()`.

**Live-caller chain:** `forecastWeatherWithConfidence` ← `observe.ts:455` only. `weatherSensorMultiplier` ← `info-sensors.ts#sensorNoiseMultiplier:208` ← `info.sensors`. No other caller of the helper exists.

**`--seed 1` probe:** direct helper call returns `tMaxC {p10:11.5,p50:12.6,p90:13.7}` (width 2.2) with no sensors; `get_weather_forecast` returns width 2.2 before the station and 1.1 after (`× 0.5`). The bands are advisory only — no work-order or settlement consumer (`submit_forecast`/`get_forecast_calibration` at `info-economy.ts:1008,1113` only record/grade).

**Impact:** `lat.md/weather.md#Forecasts` names the helper as the producer of confidence-bearing outlooks, but ownership cannot change its output; a caller using the public helper directly never sees a fidelity benefit.

**Fix:** add a `noiseMultiplier: number = 1` parameter to `forecastWeatherWithConfidence` and scale each `forecastInterval` half-width by it inside the helper; change `observe.ts:455-484` to pass `weatherSensorMultiplier(...)` and delete the local `tighten()`; export the helper unchanged from `src/farmbench/public/engine-misc.ts` and update `lat.md/weather.md#Forecasts`.

---

## F7 — Low: `market_terminal` is mapped to `imagery` state and mis-bucketed in NAV

**File/symbol:** `src/farmbench/tools/registry/info-records.ts#toSensorState:28-37` maps `sensor.kind === 'market_terminal'` to `SensorState['kind'] = 'imagery'`. `src/farmbench/engine/scoring.ts#SENSOR_RESIDUAL_CENTS:113-123` therefore credits 50,000¢ (imagery) for a 12,000¢ purchase.

**Live-caller chain:** `toSensorState` ← `info-economy.ts#buy_sensor:347` → `state.sensors` → `sensorCapitalCents:145`.

**`--seed 1` probe:** `probe-nav-mint.ts` shows `market_terminal` → `sensorStateKind:'imagery'`, NAV bucket 50,000¢, +38,000¢ mint. The info-domain `marketSensorMultiplier` (`info-sensors.ts:212-216`, consumed by `info-advice.ts:153`) still works because it reads `info.sensors`, so the state-domain mapping is purely a scoring/observability defect.

**Fix:** add a `market_terminal` variant to `SensorState['kind']` and a corresponding `SENSOR_RESIDUAL_CENTS` entry priced from `costCents`, or exclude `market_terminal` from `sensorCapitalCents` since it produces no physical residual; keep `marketSensorMultiplier` on the info-domain path.

---

## F8 — Low: three overlapping sensor read tools with inconsistent payloads

**File/symbol/chain:** `get_sensors` (`src/farmbench/tools/registry/info-economy.ts:368`) → `TOOL_REGISTRY` (`registry.ts:119`); `list_sensors` (`src/farmbench/tools/registry/info-value.ts:33-42`) spreads `listSensors`, which is declared at `info-value.ts:27` as `implementedTool('get_sensors')` — i.e. the *same handler* re-exported under a second name with a different description, so it returns the identical `{sensors, expired, catalogue}` payload and inherits F4; `get_value_of_information` (`info-value.ts:67-109`) is a third, differently-shaped descriptive read. All three are live (`TOOL_REGISTRY` count 408 on the final re-run; all three names present in the `--seed 1` probe).

**Impact:** an agent must discover which of three near-identical reads to call, and two of them are the same tool under different names. Combined with F4 and F5, none answers "what is my effective moisture/weather noise and sensor NAV right now?"

**Fix:** designate `get_sensors` as canonical and extend it with the F4 multipliers and F5 capital line; delete the `list_sensors` duplicate (or keep it as a documented deprecated alias); keep `get_value_of_information` descriptive but link it from `get_sensors` output.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `SENSOR_RESIDUAL_CENTS` ≠ `buy_sensor` price; every sensor raises holding NAV (yield monitor +178,000¢) |
| F2 | High | JSON sensor catalog is loaded/validated but never used; purchase/fidelity/scoring use a hardcoded duplicate |
| F3 | High | Published `noiseMultiplier` 0.62 never reaches `sensorIrrigationAdvice`; a separate 0.82 factor does |
| F4 | Medium | `get_sensors` description promises a computed noise multiplier; payload has none |
| F5 | Medium | `get_observation` has no sensors list, noise multipliers, or sensor NAV line |
| F6 | Medium | `forecastWeatherWithConfidence` is sensor-agnostic; narrowing happens only in `get_weather_forecast` |
| F7 | Low | `market_terminal → imagery` mis-buckets 50,000¢ residual for a 12,000¢ purchase |
| F8 | Low | `list_sensors` is a duplicate alias of `get_sensors`; three sensor reads, no canonical status |
