# Noise floor

**Verdict: guarded.** Stacking every purchasable sensor tier cannot drive observation noise to zero.

## Intent

`lat.md/information-programs.md#Sensors and subscriptions` publishes five devices with multipliers 0.5–0.72 and a 0.15 clamp, so hardware cannot mint certainty; `lat.md/providers.md#Fidelity and perturbation` keeps observability changes outside canonical state.

## Reality (source-verified)

- `src/farmbench/engine/info-sensors.ts:34-95` — `SENSOR_CATALOG` multipliers: 0.72 rain gauge, 0.62 soil probe, 0.6 yield monitor, 0.5 weather station, 0.7 market terminal.
- `src/farmbench/engine/info-sensors.ts:161-174` — `sensorNoiseMultiplier` multiplies active, kind/field-matching sensors, then `Math.max(0.15, Math.min(1, multiplier))`.
- `src/farmbench/engine/info-network.ts:276,335-344` — independent published-band floor `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`.
- `src/farmbench/tools/registry/info-advice.ts` — handler fidelity multiplier also floors at 0.15.

## Observed (runtime-probed)

Provider-free probe, current day 10:

| Input | `sensorNoiseMultiplier` |
|---|---|
| one `farm_weather_station` (0.5) | `0.5` |
| ten stacked weather stations | **`0.15`** (floor) |

`MIN_ADVICE_ERROR_BAND_MULTIPLIER` is `0.15` by direct import.

## Classification

**Guarded.** Three independent 0.15 floors (sensor product, handler fidelity, published band) make zero-noise unreachable. No path from purchased sensors to the hidden draw was found in the traced code.
