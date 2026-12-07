# Stage: sensor stacking vs noise floor

Stacking every sensor tier must not drive observation noise to zero. Docs:
`lat.md/information-programs.md#Sensors and subscriptions`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `buy_sensor` installs catalog devices |
| Reachable | pass | `SENSOR_CATALOG` (`src/farmbench/engine/info-sensors.ts:34`) |
| Executed | pass | `sensorNoiseMultiplier` (`:185`) used by the advice read (`info-advice.ts:547`) |
| Effective | pass | product clamped to `[0.15, 1]` (`info-sensors.ts:201`) |
| Observable/recoverable | pass | tool reports the applied multipliers (`info-advice.ts:771-772`) |
| Settled/durable | pass | installed sensors persisted with expiry (`info-sensors.ts:129-153`) |
| Repeatable/economical | pass | duplicate active device by id/field is refused (`:171-182`) |

## Per-stage trace

- Catalog: five devices with multipliers 0.5–0.72 (`info-sensors.ts:34-95`).
- Combination: unique `sensorId:fieldId` keys multiply, then
  `Math.max(0.15, Math.min(1, multiplier))` (`:196-201`).
- Fidelity floor in the band: `MIN_ADVICE_ERROR_BAND_MULTIPLIER` = 0.15
  (`src/farmbench/engine/info-network.ts:390`) also clamps the band.
- Advice read: `marketSensorMultiplier` feeds `fidelityMultiplier`
  (`info-advice.ts:547-573`).
- Error never becomes zero: two independent 0.15 floors.

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

Even at the floor the band stays a coarse 0.25-unit bucket; a zero band is
impossible because `adviceObservation` includes `Math.max(1, |rounded|)`
(`info-network.ts:455-460`).
