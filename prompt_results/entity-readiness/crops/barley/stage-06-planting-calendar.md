# Stage 6 — Planting calendar: right, too early, too late

Result: **fully functional** (all gates pass). Evidence class: `source-verified`.

Full window Mar 20–Apr 25, optimum Mar 25–Apr 10; RMA-style final day derived
from `FINAL_PLANTING_DAYS` (barley is non-RMA, day 125 / May 5). 4 °C soil gate,
early loss slope, steeper late loss slope, void coverage at 0.7.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `plant_field` / planting work order publishes `plantingWindow` with `minSoilTempC`, `finalPlantingRunDay` and late tiers; `get_crop_guide` publishes the window. |
| Reachable | pass | Planting order binds seed/machine/operator or queues; seed must have arrived. |
| Executed | pass | `applyPlantCompletion` persists planting day, fitness, soil gate and stand. |
| Effective | pass | Date and soil temperature change predicted germination, stand, coverage and yield. |
| Observable | pass | `planting_window` deadlines, `outside_catalog_window` warning, frost stand-fail advice, final-planting coverage in the lot report. |
| Settled / durable | pass | Planting-day stamp and `finalPlantingCoverage` persist into harvest and insurance settlement. |
| Repeatable | pass | A second season recomputes from its own planting day and history. |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Window | `barley.json` planting.window Mar 20–Apr 25, optimal Mar 25–Apr 10; `catalog/crops.ts#cropCalendarWindow`; `tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines` | Published optimum comes from the catalog when a catalog crop is supplied; slope still supplies soil gate/late tiers. | source-verified / committed-artifact |
| Slopes | `timing-curves.ts#PLANTING_SLOPES.barley` optimalDay 105, early 0.002/day, late 0.005/day, `minSoilTempC: 4` (94–99) | Legacy slope exists; its day-105 optimum is slightly outside the catalog optimum and is **advisory** — the agent-facing window uses the calibrated spring_grain group. | source-verified |
| Calibrated tiers | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain` (341–346): optimal 91–115, 4 °C, late tier from day 122 at 0.01/day; `#calibratedPlantingCropForCrop` maps barley → spring_grain (393); `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | Live settlement curve uses Apr 1–Apr 25 optimum, 4 °C gate and a steeper post-day-121 penalty. | source-verified |
| Soil gate | `timing-curves.ts#soilTemperatureGate` (214), `registry-work-order-planting.ts` predicted seed quality | Cold seedbed reduces predicted germination; a zero predicted seed quality refuses planting. | source-verified |
| Final planting / void | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.barley = 125` (963), `#FINAL_PLANTING_DAYS` (982), `#finalPlantingCoverage` (1020), `#FINAL_PLANTING_VOID_FACTOR = 0.7` (1033) | Post-deadline planting is allowed but voids coverage and applies a 0.7 fitness factor; public tools derive coverage from state. | source-verified |
| Contract fallback | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR = 0.8` (1111), `#CONTRACT_DISCOUNTED_CROPS` includes barley (1056), `#contractSettlementMode` (1102) | An uncontracted malting barley lot keeps the 0.8× feed/spot fallback, not a hard no-sale gate. | source-verified |
| Replant | `timing-curves.ts#replantTriggered` (559), `varieties.ts#remainingSeasonGddForDay`, `observe-alerts.ts` crust/replant alert | A crusting loss can justify a second pass; replant rebinds seed, labour and a machine through a new work order rather than a notice. | source-verified |
| Insurance parity | `insurance-engine.ts#preventedPlantingClaimKey`, `finance/insurance-night.ts#insuranceSettlementNight` | Prevented-planting uses the same calendar and refuses indemnity on an unplanted acre. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Mar 20–Apr 25 window and 4 °C gate real and consumed | `barley.json`, `timing-curves.ts`, `plantingWindowsForCrop` | source-verified | pass |
| Early/late loss slopes and final-planting deadline live | `PLANTING_SLOPES.barley`, `CALIBRATED_PLANTING_WINDOWS.spring_grain`, `finalPlantingCoverage` | source-verified | pass |
| Too-early cold soil → crusting/stand kill; too-late → lost GDD + voided coverage | `crustingEmergenceLossFraction`, `FINAL_PLANTING_VOID_FACTOR` | source-verified | pass |
| Replant work order rebinds resources | `scheduler/index.ts#runScheduler` consumes seed once on bind; `replantTriggered` | source-verified | pass |

## Findings

None. The day-105 legacy optimum is localized helper drift that does not reach
the agent-facing window or settlement; recorded as BAR-L2 (Low) in
`findings-and-fixes.md`.
