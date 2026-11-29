# Findings and fixes — soil-moisture probe (current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening with a field and cash to buy a probe, 365-day horizon; no runtime success claimed. Finding IDs preserved from prior reports; every gap re-verified against current source.

## SM-01 — Published 0.62 noise band becomes 0.82 in advice [Medium]

- **Evidence**: `SENSOR_CATALOG.soil_moisture_probe.noiseMultiplier = 0.62` (`info-sensors.ts:55`). `tools/registry/info-records.ts#toSensorState:47` maps `accuracy = clampUnit(1 - sensor.noiseMultiplier)` → 0.38 with `drift: 0` (`:48`). `engine/sensor-irrigation.ts#moistureNoiseMultiplier:59` computes `max(0.2, min(1, 1.2 - accuracy + drift))` → 0.82. `sensorIrrigationAdvice:80` applies `errorMm = (draw×2−1) × 12 × 0.82` → ±9.84 mm instead of the advertised ±7.44 mm.
- **Impact**: the instrument's published accuracy benefit is materially under-delivered in the only decision that consumes it; the agent pays 24,000¢ for a smaller improvement than advertised.
- **Exact fix**: in `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier`, use the installed public `noiseMultiplier` directly (or map accuracy so `1.2 − accuracy === noiseMultiplier`), preserving the catalog band.
- **Positive regression**: with one active probe, `advice.noiseMultiplier === 0.62` and the error bound is ±7.44 mm.
- **Negative regression**: with no sensor, `noiseMultiplier === 1` and the bound stays ±12 mm; hidden truth is never exposed.

## SM-02 — Field-binding helper does not verify field existence [Low]

- **Evidence**: `engine/info-sensors.ts#sensorAppliesToField:111-116` accepts any non-null `fieldId` for a field device; `createInstalledSensor:119-142` stamps it without state. The public `buy_sensor` handler validates `state.fields` (`tools/registry/info-economy.ts:301-312`, `UNKNOWN_FIELD`), so the exploit is not reachable through the tool surface.
- **Impact**: a direct engine caller could bind a probe to a nonexistent field, weakening the "one probe → one real field" invariant.
- **Exact fix**: pass `FarmState` into `createInstalledSensor` (or validate in the helper using a field-id set) and reject unknown ids with `UNKNOWN_FIELD`.
- **Positive regression**: `buy_sensor {sensorId:'soil_moisture_probe', fieldId:'field-1'}` creates exactly one bound sensor.
- **Negative regression**: an unknown field id returns `UNKNOWN_FIELD` with no cash debit or sensor row.

## SM-03 — Catalog is a TS constant, not loader-backed [Low]

- **Evidence**: `SENSOR_CATALOG` is a hardcoded array (`info-sensors.ts:34-95`); `catalog/sensors.ts#loadSensorCatalog` loads a JSON sensor catalog but the buy/read tools import the TS constant directly (`info-economy.ts:13,399`). No provenance/confidence fields are exposed for sensor terms.
- **Impact**: doc claims about catalog-authoritative, provenance-backed sensor terms are only partially true; price/noise live in code.
- **Exact fix**: make `buy_sensor`/`get_sensors` consume the validated loaded sensor catalog (or document `SENSOR_CATALOG` as the authoritative constant).
- **Positive regression**: `get_sensors` returns the same `noiseMultiplier`/`costCents` used by `buy_sensor`.
- **Negative regression**: a caller-supplied `sensorId`/price is rejected with `UNKNOWN_ID`/catalog price.

## Now-fixed / resolved (re-verified)

- `buy_sensor`/`get_sensors` are provider-visible with complete schemas (aliases, quantity 1–10, `MAX_SENSORS`, cash/hour checks).
- No caller-forged id or price: `sensorDefinition` is the sole authority; cash debit from catalog cost.
- `sensorResidualCents('soil_probe')` = purchase cost, counted once in `computeNav` (`scoring.ts:232-238`).
- `sensorIrrigationAdvice` → gated `schedule_irrigation` → `settleVariableIrrigation` once at `applyIrrigateCompletion` (`water-rights.ts:1200`).

## Non-findings / verified-correct boundaries

The band derives from published accuracy, never hidden `field.soil.waterMm`; `observe` exposes only the noisy read, multiplier and confidence. No right/burst/saturated gate is bypassed by advice.
