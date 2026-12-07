# Stage 4 — Noise tightening

Does `sensorNoiseMultiplier` actually drop once the sensor is owned?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Multiplier multiplies active sensor factors | Yes | `src/farmbench/engine/info-sensors.ts:185-202` |
| Clamped to 0.15..1 | Yes | `info-sensors.ts:201` |
| Live in weather advice | Yes | `weatherSensorMultiplier` `info-sensors.ts:234`, caller `src/farmbench/tools/registry/info-advice.ts:545` |
| Live in price advice | Yes | `marketSensorMultiplier` `info-sensors.ts:242`, caller `info-advice.ts:547` |
| Live in free weather forecast | Yes | `src/farmbench/tools/registry/observe.ts:536`
| Live in scouting | Yes | `scoutingSensorMultiplier` `info-sensors.ts:219`, caller `src/farmbench/tools/registry/field-work.ts:830` |
| Moisture probe multiplier affected by drift/accuracy | **No** | `moistureNoiseMultiplier` prefers the catalog value `src/farmbench/engine/sensor-irrigation.ts:187-190` |

## Trace

- Tool/schema: `sensorNoiseMultiplier(sensors, kinds, fieldId, current)`.
- Handler: callers pass `info.sensors`.
- Engine mutation: none (read helper).
- Source symbol: `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`.
- Evidence class: source-verified.

Verdict: Functional on info-network reads; the parallel moisture path ignores stored accuracy (F2).
