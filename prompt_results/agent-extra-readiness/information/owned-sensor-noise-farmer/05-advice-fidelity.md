# Stage 5 — Advice fidelity

Question: does `sensorIrrigationAdvice` change its recommendation when the multiplier tightens?

## What works

- `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` computes `noise = moistureNoiseMultiplier(sensors, field.id, current)`, draws one seeded uniform on the `sensors` stream, and returns `observedMoistureMm = waterMm + (draw*2-1) * BASE_MOISTURE_ERROR_MM(12) * noise`, `advisedMm = clamp(target − observed, 0, 50)` with `target = fieldCapacity * 0.75`, plus `noiseMultiplier` and `confidencePct` (source-verified, lines 239–268).
- The live caller is the `schedule_irrigation` tool (`src/farmbench/tools/registry/crop-animal-expansion.ts` line ~312), which turns a positive `advisedMm` into a real irrigate work order through `assertIrrigationOrderGates`. Lower noise → different advised depth → different order quantity.
- `moistureNoiseMultiplier` accepts soil_probe, soil_moisture and weather_station kinds, applies drift and recalibration accuracy, skips expired/outaged units, and floors at 0.15 (lines 188–235).

## What is broken or missing

- `sensorIrrigationAdvice` takes `state.sensors` while every other fidelity read takes `infoNetwork.sensors` (F1).
- No observation publishes the advice's noise/confidence outside the tool call, so an agent cannot see the expected precision before booking.

## Evidence

- Source-verified: `sensor-irrigation.ts` lines 155–268; `crop-animal-expansion.ts` lines 300–335.
