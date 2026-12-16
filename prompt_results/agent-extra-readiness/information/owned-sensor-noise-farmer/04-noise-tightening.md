# Stage 4 — Noise tightening

Question: does `sensorNoiseMultiplier` actually drop once the sensor is owned?

## What works

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` iterates `activeSensors`, filters by requested kinds and field scope (a field device applies only to its field; farm-wide devices apply with `fieldId: null`), dedupes by `sensorId:fieldId`, multiplies catalog multipliers, and clamps to `[0.15, 1]` (source-verified, lines 202–220).
- Catalog multipliers are 0.5–0.72 (`SENSOR_CATALOG`), so each owned unit strictly lowers the product until the floor.
- `weatherSensorMultiplier` and `marketSensorMultiplier` are thin wrappers over it and are called by `src/farmbench/tools/registry/info-advice.ts` (lines ~545–550), `src/farmbench/tools/registry/observe.ts` (line ~540), `src/farmbench/engine/imagery.ts` (line ~171) and `scoutingSensorMultiplier` from `src/farmbench/tools/registry/field-work.ts` (line ~848).

## What is broken or missing

- The multiplier is computed from the info store, while the irrigation advice computes its own from the mirror (`moistureNoiseMultiplier`), so the same purchase can tighten one read and not another if the stores diverge (F1).
- A field-scoped device only helps reads that pass its field id; a weather station is farm-wide and helps all fields.

## Evidence

- Source-verified: `info-sensors.ts` lines 202–265; call sites listed above.
