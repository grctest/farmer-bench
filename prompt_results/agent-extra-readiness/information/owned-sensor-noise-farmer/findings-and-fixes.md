# Findings and fixes — owned sensor noise (current source)

Severity-ranked. `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

## F1 — MEDIUM: two sensor stores diverge on expiry (NAV and irrigation keep dead devices)

`buy_sensor` writes both `infoNetwork.sensors` (expiring `InstalledSensor`) and top-level `state.sensors` (`SensorState`, `active: true`, no expiry). `info.sensors` expires via `infoNotExpired`; nothing flips `state.sensors.active` to false, so beyond one season a lapsed device still improves irrigation advice and still counts in NAV. [source-verified]

- Evidence: `src/farmbench/tools/registry/info-economy.ts:336-362`; `toSensorState` at `info-records.ts:28-50`; `activeSensors` at `info-sensors.ts:144-158`; no `active=false` writer for sensors (grep across engine/tools); NAV at `scoring.ts:233-239`; irrigation at `sensor-irrigation.ts:38`. [source-verified]
- Fix: derive one authority from the other, or add a Night sweep that sets `state.sensors[k].active = false` when the matching `InstalledSensor` fails `infoNotExpired`; key both by the same sensor id.
- Verified fixed? No.

## F2 — LOW: published catalog noise multiplier disagrees with effective irrigation multiplier

`get_sensors`/`buy_sensor` publish the catalog `noiseMultiplier` (e.g., soil probe 0.62), but `moistureNoiseMultiplier` computes `1.2 - accuracy + drift` from `accuracy = 1 - noiseMultiplier`, yielding 0.82. The agent is told 0.62 yet the advice uses 0.82. [source-verified] [runtime-probed]

- Evidence: `info-economy.ts:371,394` vs `info-records.ts:47` and `sensor-irrigation.ts:56-59`; probe `IRRIG_SENSOR noiseMultiplier 0.82`. [runtime-probed]
- Fix: publish `effectiveNoiseMultiplier` computed by `moistureNoiseMultiplier` in the sensor status, or make `toSensorState` set accuracy so that `1.2 - accuracy = sensor.noiseMultiplier` (accuracy `= 1.2 - noiseMultiplier`, clamped), aligning both surfaces.
- Verified fixed? No.

## F3 — LOW: advice change can be invisible at capped decision points

In the fixed-seed irrigation probe, tighter fidelity changed the observed moisture (21.8 → 21.5 mm) and confidence (0 → 18%), but `advisedMm` stayed at the `MAX_ADVISED_IRRIGATION_MM = 50` cap, so no work-order size changed at that state. [runtime-probed]

- Evidence: `src/farmbench/engine/sensor-irrigation.ts:20,81-94`; probe with field water 20 mm/capacity 100 mm; work-order call at `registry/crop-animal-expansion.ts:298-317`.
- Fix: publish the pre-cap `advisedMm` (or `uncappedDeficitMm`) so the agent can see fidelity changes even when the implemented amount saturates, and add an A/B fixture near the cap boundary to the docs.
- Verified fixed? No — not a wiring defect, an observability limitation.

## Now-fixed items (previous suspected seams resolved against current source)

- **Purchase is a real debit:** `buy_sensor` → `payCash` → `postLedgerEntry` (`info-common.ts:55-81`). [source-verified]
- **Ownership persists:** both stores written at `info-economy.ts:351-362`. [source-verified]
- **Noise multiplier tightens advice:** `weatherSensorMultiplier`/`marketSensorMultiplier` feed `fidelityMultiplier` (`info-advice.ts:430-454`). [source-verified]
- **Irrigation advice consumes owned sensors:** `sensorIrrigationAdvice(state.sensors)` live at `crop-animal-expansion.ts:298-303`; probe noise 1 → 0.82. [runtime-probed]
- **Forecast bands narrow:** `tightenForecastInterval(..., weatherSensorMultiplier)` at `observe.ts:504-553`; probe `{2.4,5,7.6}` → `{3.7,5,6.3}`. [runtime-probed]
- **NAV bucket is live:** `sensorCapitalCents` called at `scoring.ts:589`; residual ≤ cost. [source-verified]
