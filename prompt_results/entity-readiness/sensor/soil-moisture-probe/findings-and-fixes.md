# Findings and fixes — soil-moisture probe (current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; no runtime success claimed.

## SM-01 — Published 0.62 noise band becomes 0.82 in advice [Medium]

- **Evidence**: `SENSOR_CATALOG.soil_moisture_probe.noiseMultiplier = 0.62` (`info-sensors.ts:54-57`); `toSensorState` maps `accuracy: clampUnit(1 - sensor.noiseMultiplier)` (`tools/registry/info-records.ts:47`) → 0.38, then `moistureNoiseMultiplier` computes `max(0.2, min(1, 1.2 - accuracy + drift))` (`sensor-irrigation.ts:56-59`) → 0.82 with zero drift. `sensorIrrigationAdvice` applies `errorMm = (draw×2−1) × 12 × noise` (`:79`), so the probe's band is ±9.8 mm instead of the advertised ±7.4 mm.
- **Impact**: the instrument's published accuracy benefit is materially under-delivered in the only decision that consumes it; the agent pays 24,000¢ for a smaller improvement than advertised.
- **Exact fix**: in `engine/sensor-irrigation.ts#moistureNoiseMultiplier`, use the installed sensor's published `noiseMultiplier` directly (or map accuracy so `1.2 − accuracy === noiseMultiplier`), preserving the catalog band.
- **Positive regression**: with one active probe, `advice.noiseMultiplier === 0.62` and the error bound is ±7.44 mm.
- **Negative regression**: with no sensor, `noiseMultiplier === 1` and the bound stays ±12 mm; hidden truth is never exposed.

## SM-02 — Field-binding helper does not verify field existence [Low]

- **Evidence**: `engine/info-sensors.ts#sensorAppliesToField:111-116` accepts any non-null `fieldId` for a field device; `createInstalledSensor:119-142` stamps it without state. The public `buy_sensor` handler validates `state.fields` (`tools/registry/info-economy.ts:300-311`, `UNKNOWN_FIELD`), so the exploit is not reachable through the tool surface.
- **Impact**: a direct engine caller could bind a probe to a nonexistent field, weakening the "one probe → one real field" invariant.
- **Exact fix**: pass `FarmState` into `createInstalledSensor` (or validate in the handler only and document the seam) and reject unknown field ids with `UNKNOWN_FIELD`.
- **Positive regression**: `buy_sensor {sensorId:'soil_moisture_probe', fieldId:'field-1'}` creates one bound sensor.
- **Negative regression**: an unknown field id returns `UNKNOWN_FIELD` with no cash debit or sensor row.

## SM-03 — Catalog is a TS constant, not loader-backed [Low]

- **Evidence**: `SENSOR_CATALOG` is a hardcoded array (`info-sensors.ts:34-95`); unlike `catalog/water.ts#loadWaterCatalog`, there is no JSON sensor catalog with `provenance`/confidence fields in `catalog/data/`.
- **Impact**: doc claims about catalog-authoritative sensor terms with provenance are only partially true; price/noise live in code.
- **Exact fix**: documentation-only — state that `SENSOR_CATALOG` in `engine/info-sensors.ts` is the authority, or add a validated JSON catalog with provenance.
- **Positive regression**: `get_sensors` returns the same `noiseMultiplier`/`costCents` used by `buy_sensor`.
- **Negative regression**: a caller-supplied `sensorId`/price is rejected with `UNKNOWN_ID`/catalog price.

## Now-fixed / resolved

- `buy_sensor`/`get_sensors` are provider-visible with complete schemas (aliases `sensorId`/`sensor`/`sensor_id`, `field_id`, quantity 1–10, `MAX_SENSORS` cap).
- No caller-forged id or price: `sensorDefinition` is the sole authority; cash debit from `sensor.costCents`.
- `sensorResidualCents('soil_probe')` = purchase cost, counted in `computeNav` (`scoring.ts:236`) — buying cannot mint NAV.
- `sensorIrrigationAdvice` → `schedule_irrigation` creates a gated irrigation work order; `settleVariableIrrigation` is called once at `applyIrrigateCompletion` (`water-rights.ts:1200`).

## Non-findings / verified-correct boundaries

The error band derives from published accuracy, never the hidden `field.soil.waterMm`; `observe` exposes only the noisy reading, multiplier and confidence. No right/burst/saturated gate is bypassed by advice (`assertIrrigationOrderGates`).
