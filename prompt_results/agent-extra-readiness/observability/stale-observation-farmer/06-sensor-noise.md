# Stage 6 — Sensor noise

## Question

Does `sensorNoiseMultiplier` reach an installed sensor and affect the imagery reading's confidence, so confidence can help distinguish a good reading from a stale one?

## Intended contract (docs)

`lat.md/information-programs.md#Sensors and subscriptions:13-17` says sensors reduce noise on scouting, weather and market signals and that `sensorNoiseMultiplier` reduces error. `lat.md/crops.md#Precision imagery and decision support:69-73` says imagery products publish noise bands and readings carry confidence. The prompt's suspected seam: the noise model may be published without a live sensor caller.

## What works

- `sensorNoiseMultiplier` is **not** globally dead. Live callers found: `scoutingSensorMultiplier` (`info-sensors.ts:195`), `weatherSensorMultiplier` (`:208`), `marketSensorMultiplier` (`:216`), consumed by `src/farmbench/tools/registry/field-work.ts:556` (scouting), `src/farmbench/tools/registry/observe.ts:448` (forecast interval narrowing), `src/farmbench/tools/registry/info-advice.ts:151` (advice precision), and `src/farmbench/tools/registry/info-economy.ts:572,808`.
- Buying hardware is live: `--seed 1` `buy_sensor {sensorId:'soil_moisture_probe', fieldId:'F-001'}` returned `OK`, sensors `0 → 1`, `activeSensorsNow: 1`. The multiplier with the probe was `0.62` vs `1` without, matching `SENSOR_CATALOG` (`info-sensors.ts:48-58`). So the noise model does reach installed sensors on the scouting/forecast/advice paths.

## What is broken or missing for an AI agent

- **Sensor noise does not reach imagery confidence.** `orderImagery` computes `noiseScale = profile.baseNoise * (1 + profile.cloudRisk)` (`imagery.ts:133`) and `confidence = 1 - noiseScale*2` (`imagery.ts:150-151`); it never reads `state.extendedSystems.infoNetwork.sensors` and never calls `sensorNoiseMultiplier`. `--seed 1` probe: after installing the soil probe (scouting multiplier 1 → 0.62), a newly ordered `satellite_ndvi` reading still had `confidence: 0.808`, identical to the pre-sensor order. The doc's "sensors reduce observation noise" does not hold for the imagery reading under audit.
- **Confidence is static and does not encode freshness.** The `confidence` field is derived only from the product's base noise and cloud risk at order time; a day-1 reading and a day-365 stale reading of the same product carry the same confidence. The agent cannot use confidence to tell fresh from stale — only the post-expiry alert (stage 4) distinguishes them.
- There is no per-reading error band in the agent-facing view: `imageryAdvice` publishes only `nitrogenFactor`, `irrigationFactor`, `confidence` (`imagery.ts:198-213`), and `get_imagery_status` echoes those. No `validUntil`/age is shown alongside confidence.

## Fix

1. In `orderImagery`, fold installed-sensor noise into the imagery draw: `const sensorMultiplier = sensorNoiseMultiplier(state.extendedSystems?.infoNetwork?.sensors, ['field_sensor','soil_probe'], fieldId, infoDate(clock.yearIndex, clock.day))` and use `noiseScale = profile.baseNoise * (1 + profile.cloudRisk) * sensorMultiplier`; recompute `confidence` from that scale so an installed probe measurably raises fidelity.
2. Add a bounded `errorBand` (per index) and the expiry `InfoDate` to `ImageryValues`/`ImageryAdvice` output so the agent sees precision and freshness together.
3. Add a `--seed 1` regression asserting `confidence(with soil_probe) > confidence(without)` for the same product/field/day, and that confidence never changes a stale reading into a fresh one.

## Evidence citations

`src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier:161-174`, `#scoutingSensorMultiplier:189-201`, `#weatherSensorMultiplier:204-209`, `#marketSensorMultiplier:212-217`, `#activeSensors:145-158`; `src/farmbench/tools/registry/field-work.ts:556-567`; `src/farmbench/tools/registry/observe.ts:448-467`; `src/farmbench/tools/registry/info-advice.ts:151-164`; `src/farmbench/tools/registry/info-economy.ts#buy_sensor:246-360`, `:572,808`; `src/farmbench/engine/imagery.ts#orderImagery:133,150-151`, `#imageryAdvice:198-213`; `--seed 1` probe fields `stage6`.
