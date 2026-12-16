# Findings and fixes: market data terminal

Evidence: source-verified. No runtime probe.

## F-01 (Low) Drift and recalibration do not reach the market multiplier

- Where: `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`:203-220`), `#marketSensorMultiplier` (`:259-265`) versus `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`:185-236`).
- Why it matters: the terminal's fidelity is static; a drifted unit reads as fresh, and a paid recalibration changes nothing on this path.
- Fix: apply drift/accuracy normalisation in `sensorNoiseMultiplier` (shared fix with the other sensor audits).
- Positive regression: drift widens the market-advice band; recalibration narrows it.
- Negative regression: a fresh terminal returns exactly the catalog 0.7.
