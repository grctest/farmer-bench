# Findings and fixes — rain gauge (current source)

**source-verified** unless labeled. Seed 7, `standard`, one field-bound gauge, 365-day horizon; no runtime success claimed.

## RG-01 — Published 0.72 noise multiplier becomes 0.92 in irrigation advice [Medium]

- **Evidence**: `SENSOR_CATALOG.rain_gauge.noiseMultiplier = 0.72` (`info-sensors.ts:43`). `tools/registry/info-records.ts#toSensorState:36-37,47` maps the gauge to public kind `soil_moisture` with `accuracy = 1 − 0.72 = 0.28`. `engine/sensor-irrigation.ts#moistureNoiseMultiplier:40-47` accepts `soil_moisture` and computes `max(0.2, min(1, 1.2 − 0.28 + 0)) = 0.92`.
- **Impact**: the gauge's advertised 0.72 band is under-delivered in the moisture/irrigation decision; the scouting path (raw 0.72) and moisture path (0.92) disagree about the same device.
- **Exact fix**: in `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier`, consume the published `noiseMultiplier` directly or map accuracy so `1.2 − accuracy === noiseMultiplier`; apply the same fix for all aliased public kinds.
- **Positive regression**: with one active gauge, `advice.noiseMultiplier === 0.72` at seed 7.
- **Negative regression**: with no gauge, advice stays at the base 12 mm error and hidden truth is never exposed.

## RG-02 — Public scope contradicts the focus map [Medium]

- **Evidence**: `engine/info-sensors.ts#sensorKindsForFocus:181-184` gives moisture focus only `['weather_station','soil_probe']`, and the prompt scope says the gauge covers pest/weed/stand but not moisture or weather truth. However `toSensorState:36-37` publishes the gauge as `soil_moisture`, and `sensor-irrigation.ts:40-47` counts `soil_moisture` as a moisture sensor.
- **Impact**: the gauge silently narrows irrigation advice, so an agent reading one authority (`sensorKindsForFocus`) and another (`moistureNoiseMultiplier`) gets different answers; the documented scope boundary is wrong.
- **Exact fix**: align the two authorities — either map `rain_gauge` to a non-moisture public kind (e.g. `field_sensor`) so it only feeds scouting, or add `soil_moisture` to `sensorKindsForFocus('moisture')` and update the design text. Keep NAV residual mapping consistent with whichever kind is chosen.
- **Positive regression**: `sensorKindsForFocus('moisture')` and `moistureNoiseMultiplier` agree on whether an active gauge affects moisture reads.
- **Negative regression**: a gauge-only farm sees no moisture-advice improvement if the scouting-only scope is chosen, and no `soil_moisture` price entry is silently lost in NAV.

## RG-03 — Residual lookup misses the installed kind [Low]

- **Evidence**: `engine/info-sensors.ts#sensorResidualCents:224-235` maps `soil_moisture → rain_gauge` but has no entry for the installed kind `field_sensor`; a direct `sensorResidualCents('field_sensor')` returns 0. NAV happens to use the public `state.sensors` kind (`soil_moisture`) at `scoring.ts:232-238`, so the device is counted.
- **Impact**: an engine-level caller using installed kinds under-values the gauge; the two kind vocabularies are inconsistent.
- **Exact fix**: add `field_sensor: 'rain_gauge'` to the `catalogId` map in `sensorResidualCents`, or make NAV and residual share one canonical kind vocabulary.
- **Positive regression**: `sensorResidualCents('field_sensor') === 18_000` and NAV still counts the gauge once.
- **Negative regression**: an unknown kind returns 0 and contributes nothing to NAV.

## Now-fixed / resolved

- Catalog row, price and field scope are exposed through `get_sensors`/`buy_sensor`; caller id/price cannot be forged.
- Field existence is validated by the handler before cash moves; install id is unique and expires on the 365-day calendar.
- Scouting decisions consume the published band through `field_sensor`.
- NAV prices the installed device at/below purchase cost through the public kind.

## Non-findings / verified-correct boundaries

The gauge never publishes hidden rainfall truth; the buy path enforces cash, owner-hour and sensor caps. Runtime outcomes and economics are **not verifiable** here.
