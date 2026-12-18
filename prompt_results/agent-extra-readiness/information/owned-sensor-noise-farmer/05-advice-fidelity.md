# Stage 5 — Advice fidelity

**Question:** does `sensorIrrigationAdvice` change its recommendation when the multiplier tightens, and does that reach a real decision?

## What works (source-verified)

- `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` (lines 238–268) computes `noise = moistureNoiseMultiplier(sensors, field.id, current)`, draws one seeded uniform on the `sensors` stream, sets `errorMm = (draw * 2 - 1) * BASE_MOISTURE_ERROR_MM * noise` (12 mm base), and derives `observedMoistureMm`, `uncappedDeficitMm`, `advisedMm` (capped at 50 mm) and `confidencePct = (1 - noise) * 100`. A tighter multiplier strictly shrinks the absolute error at the same seed/day/field, so the recommendation and confidence change when a sensor is owned. The exact hidden `field.soil.waterMm` is never published in the result.
- **Live decision path:** `src/farmbench/tools/registry/crop-animal-expansion.ts#schedule_irrigation` (order 146.5, lines 291–344) calls `sensorIrrigationAdvice(field, state.sensors, ...)`, then builds `createIrrigateWorkOrder(state, { fieldId, mm: advice.advisedMm })` and passes it through `assertIrrigationOrderGates`. `advisedMm <= 0` returns `NO_IRRIGATION_NEEDED` with the advice; otherwise a real, chargeable work order is created. This is a state mutation and settlement input, not an advisory-only record. Live caller chain: `schedule_irrigation` → `sensorIrrigationAdvice` → `moistureNoiseMultiplier` → `toSensorState` mirror written by `buy_sensor`.
- **Paid advice also tightens.** `src/farmbench/tools/registry/info-advice.ts#get_advice` combines `weatherSensorMultiplier`/`marketSensorMultiplier` with subscription and source-quality multipliers into `fidelityMultiplier` (lines 545–569), feeds it into `adviceObservation` (lines 598–603) and into `publishedForecast` (lines 186–210, called at 605–608), so advice value, error band and forecast bands all narrow from owned hardware.
- Scouting and strip trials return their `noiseMultiplier` in tool data (`info-economy.ts` lines 780–784, 1046–1052), so the agent can see the fidelity it bought.

## What is broken or missing

- No functional defect in the irrigation advice chain was found. The suspected seam (tightened multiplier never reaching `sensorIrrigationAdvice`) is **refuted**: it reaches it via the `state.sensors` mirror, and the advice drives a real irrigation work order.
- Caveat (design, not defect): `sensorIrrigationAdvice` reads the mirror, not `sensorNoiseMultiplier` directly. A state transform that keeps capital but drops the info list would not break irrigation advice but would break weather/market fidelity — see F3 in `03-ownership-state.md`.

## How to fix

None required for fidelity. Optional observability improvement: surface `advice.noiseMultiplier`/`confidencePct` in the main status view (currently only in the `schedule_irrigation` tool result) so the agent can compare a pre- and post-purchase read without invoking the mutation tool.

## Doc cross-reference

`lat.md/land-water.md#Farm utilities` states `sensorIrrigationAdvice` "proposes a pass from a bounded, seeded reading of field moisture whose error shrinks when an active soil probe is installed; the exact hidden moisture is never published." Source matches. `lat.md/information-programs.md#Advice and rumours` says paid advice omits hidden truth; `info-advice.ts` publishes a bounded band, not truth.
