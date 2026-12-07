# Stage 6 - Sensor noise

Confirm `sensorNoiseMultiplier` reaches an installed sensor and affects the reading's confidence.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Multiplier implementation | Pass | `engine/info-sensors.ts:185-202` | source-verified |
| Expiry-filtered sensors | Pass | `activeSensors` -> `infoNotExpired` (`info-sensors.ts:156-169`) |
| Clamp floor | 0.15 | `info-sensors.ts:201` | source-verified |
| Live caller - scouting | Pass | `tools/registry/info-economy.ts:642` |
| Live caller - advice/market | Pass | `info-advice.ts:545-547` via `weatherSensorMultiplier`/`marketSensorMultiplier` |
| Live caller - imagery confidence | Pass | `imagery.ts:171-176,193-194` via `weatherSensorMultiplier` |
| Live caller - observation | Pass | `registry/observe.ts:536` |
| Field-applicability filter | Pass | `sensorNoiseMultiplier` skips field sensors not matching `fieldId` (`info-sensors.ts:195`) |

## Trace

- `sensorNoiseMultiplier` walks active sensors of the requested kinds, deduplicates by `sensorId:fieldId`, multiplies, and clamps to `[0.15, 1]`.
- `orderImagery` folds `weatherSensorMultiplier` into `noiseScale` (`baseNoise * (1 + cloudRisk) * sensorMultiplier`) and derives `confidence = max(0.1, 1 - noiseScale*2)` (rounded). So an installed farm weather station measurably tightens imagery confidence.
- Scouting uses focus-specific sensor kinds; advice uses weather/market kinds. The mapping `sensorKindsForFocus` is live.
- Not a defect: a soil probe does not affect imagery, because imagery uses the weather-station kind only. That is a design choice, not a dead seam.
- Sensor records expire through the same inclusive `infoNotExpired`, so a lapsed device stops reducing noise on the day after expiry.
