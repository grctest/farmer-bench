# Stage 3 — Ownership state

**Question:** does the purchase mark the sensor as owned and persist it for later ticks?

**Source-verified — yes, with a deliberate dual write.** `buy_sensor` (`info-economy.ts:336-362`) creates each record with `createInstalledSensor` (which uses `addInfoDays` to set expiry from the catalog `lifetimeDays`) and writes it into two places:

1. `info.sensors` — the `InstalledSensor[]` info-economy seam, read by `activeSensors`, `sensorNoiseMultiplier`, `weatherSensorMultiplier`, `marketSensorMultiplier` and `informationNetworkSnapshot`;
2. `state.sensors` — the `SensorState[]` sensing seam, via `toSensorState` (`src/farmbench/tools/registry/info-records.ts:28-51`), which maps catalog kinds into `SensorState['kind']` and sets `accuracy = clampUnit(1 − noiseMultiplier)`, `active: true` and `drift: 0`.

Both are part of the returned `FarmState`, so the installed sensor survives subsequent tool calls and Night ticks. `activeSensors` re-checks expiry through `info-state.ts#infoNotExpired`, so a lifetime-expired sensor stops contributing.

**Verdict:** functional. The dual representation is the bridge that makes scouting fidelity and `sensorIrrigationAdvice` agree (stage 5). No finding.
