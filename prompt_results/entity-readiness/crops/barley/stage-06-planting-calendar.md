# Stage 06 — Planting calendar: right, too early, too late (barley)

**Stage question:** Are the Mar 20 – Apr 25 window, Mar 25 – Apr 10 optimum, 4 °C soil gate, day-125 final planting date, early/late slopes and replant path live for barley?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `plant_crop` registered; guide publishes the window. |
| Reachable | ✔ | source-verified | Seed inventory and field required. |
| Executed | ✔ | source-verified | `createCropStand` on plant completion; replant work order. |
| Effective | ✔ | source-verified | Slopes, gate and final coverage consumed. |
| Observable & recoverable | ✔ | source-verified | Window published; replant trigger exists. |
| Settled & durable | ✔ | source-verified | Stand persists. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`plant_crop` → `registry-work-order-planting.ts` → `createCropStand` (`phenology.ts:374`) → `plantingDateYieldFactor`/`calibratedPlantingYieldFactor` → `soilTemperatureGate` (`timing-curves.ts:212`) → `finalPlantingCoverage` (`:1019`) → stand → guide window.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Window Mar 20–Apr 25 | `barley.json` `planting.window` | source-verified | Present |
| Optimum Mar 25–Apr 10 | `barley.json` `planting.optimal_window` | source-verified | Present |
| Slope optimal day 105 | `src/farmbench/engine/timing-curves.ts:93` `PLANTING_SLOPES.barley` | source-verified | Present |
| 4 °C soil gate | `PLANTING_SLOPES.barley.minSoilTempC = 4` (`:97`) | source-verified | Present |
| Final planting day 125 | `src/farmbench/engine/timing-curves.ts:959` | source-verified | Present |
| Void factor 0.7 | `src/farmbench/engine/timing-curves.ts:1032` | source-verified | Present |
| Replant trigger deadline 125 | `src/farmbench/engine/timing-curves.ts:542` | source-verified | Present |

## Source-verified specifics

- `PLANTING_SLOPES.barley` = `{ optimalDay: 105, lossPerDayEarly: 0.002, lossPerDayLate: 0.005, minSoilTempC: 4 }`; the late slope is 2.5× early.
- `calibratedPlantingCropForCrop` maps both oats and barley to `spring_grain` (`timing-curves.ts:424`), so the calibrated window is shared.
- `finalPlantingCoverage('barley', day>125)` returns `void_uninsured` without an override.

## Gaps

- **[INVALIDATED] B-05:** the day-125 deadline **is** printed by `get_crop_guide` (`observability.ts:1787` publishes `finalPlantingDay` for every crop).
- Replant rebinding is shared; not barley-probed.
