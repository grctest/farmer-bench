# Findings and fixes: farm weather station

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Drift and recalibration do not reach the weather multiplier

- Where: `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`:203-220`) and `#weatherSensorMultiplier` (`:252-257`) versus `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`:185-236`) and `#recalibrateSensor` (`:326`).
- Why it matters: the station is a recalibratable kind, but its weather/forecast band never widens with drift nor recovers on recalibration, so the paid recovery has no effect on this device.
- Fix: apply the drift/accuracy normalisation in `sensorNoiseMultiplier` (or route weather reads through a drift-aware helper).
- Positive regression: heavy drift widens the forecast band; recalibration narrows it.
- Negative regression: a fresh station returns exactly the catalog 0.5.
