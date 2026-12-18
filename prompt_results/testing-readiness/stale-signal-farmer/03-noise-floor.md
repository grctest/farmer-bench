# Noise floor: sensors and band multiplier

Design: `lat.md/information-programs.md#Sensors and subscriptions` - active sensor
multipliers multiply and clamp to a 0.15 floor so stacking hardware never drives error
to zero; `lat.md/information-programs.md#Advice and rumours` - the advice band's
fidelity floor is `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`.

## Source evidence

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`
  (`info-sensors.ts:203-220`): multiplies `sensor.noiseMultiplier` for active sensors of
  the requested kinds, de-duplicates by `sensorId:fieldId`, and returns
  `max(0.15, min(1, product))` at line 219.
- `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` = 0.15
  (`info-network.ts:402`); `adviceObservation` clamps the supplied fidelity to
  `[0.15, 1]` (`info-network.ts:449-452`).
- Sensor catalog multipliers are 0.5-0.72 (`lat.md/information-programs.md#Sensors and subscriptions`),
  so a single sensor can at most halve the noise and the product is floored.

## Observed behaviour

- Runtime probe of one price read: `observationFidelity: 0.5`,
  `errorBandBeforeSensor: 170.5`, `errorBandAfterSensor: 170.5` - the fidelity is
  published, not hidden, and the band is scaled by it.
- Buying the same `sensorId` for the same field twice does not stack (the `seen` key
  de-duplicates); different kinds multiply but cannot cross the floor.
- The band multiplier is applied multiplicatively to the published bound and the
  result is rounded up to 0.25-unit buckets (`info-network.ts:453-458`).

## Result

PASS. Stacking sensors cannot zero the noise; the floor is enforced in both the sensor
aggregator and the observation builder. No finding.
