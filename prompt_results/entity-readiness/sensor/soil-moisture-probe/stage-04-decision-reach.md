# Stage 4 — Decision reach (`soil_moisture_probe`)

Verdict: **fully functional** (with maintenance notes SM-02/SM-03). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Actionable target | `sensorIrrigationAdvice` returns integer `advisedMm` capped at 50 and target fraction 0.75 | `engine/sensor-irrigation.ts:14–20, 65–95` |
| Live tool | `schedule_irrigation` calls the advice with seeded current date | `tools/registry/crop-animal-expansion.ts:280–330` |
| Feasibility | `assertIrrigationOrderGates` calls `checkIrrigationFeasibility` and mirrors its rejection codes | `tools/registry/field-work-irrigation-gates.ts:32–108` |
| Gates | `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` | `engine/water-rights.ts:336–357, 360–489` |
| No-advice | `NO_IRRIGATION_NEEDED` when advised mm ≤ 0 | `crop-animal-expansion.ts:304–310` |
| Settlement link | work order settles through `applyIrrigateCompletion` | `engine/water-rights.ts:1077+` |

## Complete trace

- **Tool/schema**: `schedule_irrigation { fieldId|field_id }`; no caller-supplied mm, moisture or noise.
- **Reachability**: requires a real field, no energy-site flag, and passing order gates.
- **Execution**: noisy advice → work order with engine-derived mm → feasibility/order gates → state mutation only on success.
- **Scheduler/Night**: work order completion is the settlement point (SM-03: advice alone does not post water).
- **Persisted state/invariants**: work order and per-zone irrigation records persist.
- **Observation/alert**: handler returns `advice` (advisedMm, observed moisture, noise, confidence) and `orderId`.
- **Ledger/NAV**: no cash at proposal; energy posted at completion.
- **Exact fix (SM-02/SM-03, Low)**: document that `info-sensors.ts#sensorNoiseMultiplier` (scouting) and `sensor-irrigation.ts#moistureNoiseMultiplier` (irrigation) are separate seams sharing catalog accuracy, and have `schedule_irrigation` return the completion enabling tool (`activate_work_order`) explicitly.
- **Positive regression**: with a probe installed, `schedule_irrigation` returns a smaller error band and a feasible order for a dry field with a right.
- **Negative regression**: no right, active burst or saturated soil returns the specific gate code and creates no order.
