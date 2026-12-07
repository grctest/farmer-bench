# Stage 4 - Trafficability and irrigation decisions

Question: does texture change work windows and irrigation need?

## Design intent

`lat.md/land-water.md` "Irrigation timing": stage-weighted demand and irrigation windows decide when watering pays; `lat.md/crops.md` "Soil": `isTrafficable` gates fieldwork.

## What works

- `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464`) blocks work on frozen or saturated ground; because saturation is measured against available water and WFPS, a clay field reaches the wet threshold sooner than sand.
- Irrigation feasibility is gated by `checkIrrigationFeasibility` and `assertIrrigationOrderGates`; `irrigationWindowAdvice` publishes the stage weight and peak window.
- `variableIrrigationFactor` and `sensorIrrigationAdvice` let the agent target water by zone and by a bounded moisture reading.
- `waterFilledPoreSpace` is the shared dynamic wetness input.

## What is broken or missing for an AI agent

- The irrigation advisory is stage-based, not texture-aware: `IRRIGATION_STAGE_WEIGHTS` does not consider field capacity or wilting point, so the recommended timing is the same for a sand and a clay field that hold very different water.
- Pump-dependent orders are gated by well/pump service, but the agent is not told how many mm a texture can store before it needs water.
- Sensor readings are noisy and the exact hidden moisture is never published, so the agent must combine texture limits with the sensor.

## How to fix

- Add a texture-aware irrigation need (deficit below field capacity scaled by available water) to `irrigationWindowAdvice`.
- Publish "mm to refill to field capacity" per field.
