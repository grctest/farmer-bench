# Stage 6 - Sensor noise

Does `sensorNoiseMultiplier` reach an installed sensor and affect the reading's confidence?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions`: sensors reduce
noise on scouting, weather and market signals; the product is clamped to a 0.15
floor so stacking never drives error to zero.

## What the source shows (verified)

- `sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:185-202`)
  iterates `activeSensors` (`:156-169`, filtered by `infoNotExpired`), dedupes by
  `sensorId:fieldId`, multiplies, and clamps to `[0.15, 1]`.
- Installed-sensor callers: imagery (`src/farmbench/engine/imagery.ts:171-176`
  via `weatherSensorMultiplier`), advice reads
  (`src/farmbench/tools/registry/info-advice.ts:546-548,773`), scouting/forecast
  economy reads (`src/farmbench/tools/registry/info-economy.ts:646,949`) and the
  weather forecast tool (`src/farmbench/tools/registry/observe.ts:536`).
- In the imagery path the multiplier feeds `noiseScale`, which scales each
  index's normal draw and sets
  `confidence = max(0.1, 1 - noiseScale * 2)` (`imagery.ts:175-194`). A better
  sensor therefore raises the published confidence of the reading.

## Notes (no finding)

- `coverageAcres` is not consulted: a field device covering a fraction of the
  field applies its multiplier to the whole field
  (`info-sensors.ts:185-202`).
- Imagery noise is tightened only by `weather_station` hardware
  (`info-sensors.ts:234-239`); a `field_sensor` or `market_terminal` does not
  affect it. That may be intentional (cloud/weather) but is worth confirming.

## Verdict

**Live caller and real effect verified.**
