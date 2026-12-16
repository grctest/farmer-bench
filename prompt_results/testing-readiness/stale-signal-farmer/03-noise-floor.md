# Path 3 - Noise floor under stacked sensors

Claim under test: `sensorNoiseMultiplier` and `MIN_ADVICE_ERROR_BAND_MULTIPLIER`
must keep reconstruction impossible (`lat.md/information-programs.md#Sensors and
subscriptions`).

## Source evidence (source-verified)

- `sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:203`) multiplies
  each active sensor's `noiseMultiplier` once per `sensorId:fieldId` key and
  returns `max(0.15, min(1, multiplier))` - a hard 0.15 floor regardless of how
  many devices are installed.
- `MIN_ADVICE_ERROR_BAND_MULTIPLIER` = 0.15 (`info-network.ts:402`) floors the
  fidelity input inside `adviceObservation`.
- Subscriptions multiply their own fidelity factors and are documented in
  `lat.md/information-programs.md#Sensors and subscriptions` as clamped to the
  same 0.15 floor.
- The sensor catalog has five devices with noise multipliers 0.5-0.72, so even
  buying every tier only reaches the floor.

## Observed state changes

Installed sensors and subscriptions are persisted paid records; the multiplier
is a derived read, no draw.

## Rejection codes

`UNKNOWN_ID` on an unknown sensor id, quantity bounds (`VALIDATION_ERROR`) for
1-10 units.

## Score effect

A lower multiplier narrows advice bands, improving decisions; it never zeroes
error.

## Verdict

PASS (source-verified). Stacking hardware cannot drive the band to zero.
