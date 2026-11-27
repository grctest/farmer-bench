# Stage 5 — Advice fidelity

**Question:** does `sensorIrrigationAdvice` change its recommendation when the multiplier tightens?

**Source-verified — yes, via the mirrored `state.sensors` record.** `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` (lines 65-95) calls `moistureNoiseMultiplier` (lines 31-61), which reads `state.sensors` (`SensorState[]`), skips inactive/outage/field-mismatched devices, and multiplies `max(0.2, min(1, 1.2 − accuracy + drift))` per sensor. Because `toSensorState` sets `accuracy = 1 − catalogNoiseMultiplier`, a soil probe (0.62) yields a 0.82 multiplier and a farm weather station (0.5) yields 0.70; stacking multiplies them.

`errorMm = (draw×2−1) × BASE_MOISTURE_ERROR_MM(12) × noise`, `observedMoistureMm = max(0, field.soil.waterMm + errorMm)`, and `advisedMm` is the rounded 75%-field-capacity target minus that observation, capped at `MAX_ADVISED_IRRIGATION_MM = 50`. The live caller is `src/farmbench/tools/registry/crop-animal-expansion.ts` (`sensorIrrigationAdvice` import call site), so the advice is exposed to the agent through the public tool surface.

**Nuance (Low):** the irrigation path does not call `info-sensors.ts#sensorNoiseMultiplier`; it recomputes a different multiplier from `SensorState`. Both change with ownership, but an agent comparing the scouting multiplier and the irrigation multiplier will see different numbers for the same device.

**Verdict:** functional. **Fix (Low):** have `moistureNoiseMultiplier` call `sensorNoiseMultiplier` on the corresponding `InstalledSensor` records (or document the `1.2 − accuracy` transform) so one published multiplier governs both paths.
