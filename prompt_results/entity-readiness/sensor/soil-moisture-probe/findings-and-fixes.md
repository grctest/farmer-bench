# Findings and fixes: soil-moisture probe

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Drift and recalibration affect only the moisture-advice path

- Where: `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`:185-236`) versus `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`:203-220`), used by `scoutingSensorMultiplier`, `weatherSensorMultiplier` and `marketSensorMultiplier` (`:236-265`).
- Why it matters: one installed probe's drift is priced for irrigation but ignored for scouting, weather and market reads, so the same hardware has two different fidelities.
- Fix: make `sensorNoiseMultiplier` apply the same drift/accuracy normalisation (or route all callers through the drift-aware helper).
- Positive regression: after heavy drift, scouting and irrigation noise both widen.
- Negative regression: after recalibration both recover.

## F-02 (Low) Residual kind-to-catalog mapping is not one-to-one

- Where: `info-sensors.ts#sensorResidualCents` (`:272-284`).
- Why it matters: `soil_moisture` and `field_sensor` both map to `rain_gauge`, `imagery` to `market_terminal`; the residual is conservative but does not identify the installed device.
- Fix: map each `SensorKind` to the device actually installed (or to the minimum catalog cost with a published rationale).
- Positive regression: a yield monitor residual equals the yield-monitor cost.
- Negative regression: no residual exceeds the paid purchase cost.
