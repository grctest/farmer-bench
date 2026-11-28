# Stage 3 — Ownership state

Purchase marks ownership in both `info.sensors` and `state.sensors`, but they have divergent expiry semantics. **Works with divergence — finding F1.** [source-verified]

- `buy_sensor` appends `InstalledSensor` records to `infoNetwork.sensors` and `SensorState` records to top-level `state.sensors` via `toSensorState` (`src/farmbench/tools/registry/info-economy.ts:336-362`).
- `toSensorState` maps catalog kind/field/coverage, sets `accuracy = 1 - noiseMultiplier`, `drift = 0`, `active: true`, and copies `installedYearIndex/installedDay` (`src/farmbench/tools/registry/info-records.ts:28-50`).
- `info.sensors` expires via `activeSensors` + `infoNotExpired` (`info-sensors.ts:144-158`); `state.sensors` has no expiry field and no Night pass flips `active=false` (grep across engine/tools finds no such writer), so NAV and irrigation keep counting a device whose info-side record has lapsed. [source-verified]
- All shipped lifetimes are 1,460–3,650 days, so the divergence is only visible in multi-year runs. [committed-artifact]

Verdict: ownership persists for later ticks as promised; long-horizon divergence is the gap.
