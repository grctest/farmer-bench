# Findings and fixes — farm weather station (current source)

**source-verified** unless labeled. Seed 7, `standard`, farm-wide station purchase, 365-day horizon; no runtime success claimed.

## WST-01 — Published 0.5 accuracy degrades to 0.7 in irrigation advice [Medium]

- **Evidence**: `SENSOR_CATALOG.farm_weather_station.noiseMultiplier = 0.5` (`info-sensors.ts:79`). The weather path is honest: `weatherSensorMultiplier:204` → `sensorNoiseMultiplier:161-174` multiplies the raw 0.5. But `tools/registry/info-records.ts#toSensorState:47` maps it to `accuracy = 1 − 0.5 = 0.5`, and `engine/sensor-irrigation.ts#moistureNoiseMultiplier:59` computes `1.2 − 0.5 + drift(0) = 0.7`.
- **Impact**: the station's advertised weather fidelity is under-delivered in the irrigation decision path, and the two consumers of the same device disagree about its accuracy. An agent paying 65,000¢ gets a 0.5 band on weather reads but only a 0.7 improvement on moisture reads.
- **Exact fix**: in `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier`, derive the multiplier from the public `noiseMultiplier` (or map `accuracy` so `1.2 − accuracy === noiseMultiplier`), and add an invariant that a station's published multiplier is identical across weather and moisture helpers.
- **Positive regression**: with one active station, `advice.noiseMultiplier === 0.5` and `weatherSensorMultiplier === 0.5`.
- **Negative regression**: with no station, both helpers return 1; hidden weather/moisture truth is never exposed.

## WST-02 — Catalog is a TS constant, not loader-backed [Low]

- **Evidence**: `SENSOR_CATALOG` is a hardcoded array (`info-sensors.ts:34-95`); `catalog/sensors.ts#loadSensorCatalog` and its `supported_crop_ids` cross-reference checks are not used by `buy_sensor`/`get_sensors` (`info-economy.ts:13,399`).
- **Impact**: provenance-backed catalog claims apply to JSON domains but not to sensor terms; price and fidelity live in code.
- **Exact fix**: wire the buy/read tools to the validated loaded sensor catalog, or document `SENSOR_CATALOG` as the authoritative constant.
- **Positive regression**: `get_sensors` reports the same price/noise used by settlement and NAV.
- **Negative regression**: a caller-supplied sensor id/price is rejected with `UNKNOWN_ID`/catalog price.

## WST-03 — Prompt influence is indirect via observation [Low]

- **Evidence**: `providers/prompt.ts#buildDayPrompt:350` contains no direct station field; the station's tighter bands reach the day prompt only through `tools/registry/observe.ts:528` → observation snapshot. `lat.md/weather.md` describes the station as improving prompt strings.
- **Impact**: documentation precision only — the mechanic is live, but an auditor looking at `buildDayPrompt` alone would conclude the station is unwired.
- **Exact fix**: documentation-only — state that station fidelity reaches the agent through `get_advice`, imagery and the observation snapshot embedded by `buildDayPrompt`.
- **Positive regression**: an active station visibly narrows the forecast band in the observation carried into the day prompt.
- **Negative regression**: no station leaves the forecast band at its published base width.

## Now-fixed / resolved

- Farm-wide acquisition: `coverageAcres === null` means no field id is required; catalog-derived price and unique id are enforced.
- `sensorDefinition` is the sole price authority; caller id/price cannot be forged.
- `sensorResidualCents('weather_station')` = purchase cost, counted once in `computeNav`.
- Station multipliers are live in `get_advice`, `observe` and imagery; purchase posts one cash expense and expires on the 365-day calendar.

## Non-findings / verified-correct boundaries

`toSensorState` preserves the `weather_station` kind (unlike market terminal → imagery and rain gauge → soil_moisture), so NAV and focus mapping resolve correctly. Runtime decisions and economics are **not verifiable** here.
