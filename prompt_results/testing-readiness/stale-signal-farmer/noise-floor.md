# Noise floor

**Verdict: guarded.** Stacking every purchasable sensor tier cannot drive observation noise to zero.

## Intent

`lat.md/information-programs.md#Sensors and subscriptions` publishes five devices with multipliers 0.5–0.72 and a 0.15 clamp, so hardware cannot mint certainty. `lat.md/providers.md#Fidelity and perturbation` keeps observability changes outside canonical state.

## Reality (source-verified)

- `src/farmbench/engine/info-sensors.ts:34-95` — `SENSOR_CATALOG` multipliers: 0.72 rain gauge, 0.62 soil probe, 0.6 yield monitor, 0.5 weather station, 0.7 market terminal.
- `src/farmbench/engine/info-sensors.ts:161-174` — `sensorNoiseMultiplier` multiplies active, kind- and field-matching sensors, then `Math.max(0.15, Math.min(1, multiplier))`.
- `src/farmbench/engine/info-network.ts:335-344` — `adviceObservation` applies an independent floor `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (`:276`) to the published band.
- `src/farmbench/tools/registry/info-advice.ts:445-454` — the handler-level `fidelityMultiplier` also floors at 0.15 before it reaches both noise and band.

## Observed (runtime-probed)

Provider-free probe with three installed devices (0.72, 0.62, 0.6), current day 10:

| Input | `sensorNoiseMultiplier` |
|---|---|
| two matching `field_sensor` devices | `0.432` |
| field sensors + soil probe | `0.26784` |
| ten copies of all three tiers | **`0.15`** (floor) |

`MIN_ADVICE_ERROR_BAND_MULTIPLIER` imported directly as `0.15`.

## Classification

**Guarded.** Three independent 0.15 floors (sensor product, tool fidelity, published band) make algebraic zero-noise unreachable. No pathway from purchased sensors to the hidden truth draw was found in the traced code.
