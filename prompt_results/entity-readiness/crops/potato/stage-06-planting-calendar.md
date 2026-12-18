# Stage 6 — Planting calendar: right, too early, too late

Verdict: **fully functional** (all gates pass). Evidence: source-verified +
committed-artifact. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `plant_field`, `start_work_order` (operation `plant`), `get_crop_guide`, `get_field_status`, `get_work_orders`; deadlines via `tools/work-order-planning.ts#plantingWindowDeadlines`. |
| Registration / availability | field-work order 11 (`M/A/E`); work-order lifecycle in `registry/scheduler.ts`; observability read tools phase `*`. |
| Handler → engine mutation | `registry-work-order-planting.ts#createPlantingWorkOrder` (catalog window + final-day + plow + stone warnings, hard `PLOW_REQUIRED`/`FIELD_NOT_TRAFFICABLE` gates), `crop-completion.ts#applyPlantCompletion` (planting-fitness product). |
| Scheduler / Night caller | `scheduler/index.ts#runScheduler` consumes seed and posts expense once when a queued plant order first binds; `scheduler/carry-over.ts` handles pauses (crusting/replant/plow holds). |
| Persisted state / invariants | `stand.plantingDay`, `stand.plantingFitness`, `stand.gddAccrued/gddTarget`, `field.plowRequiredNext`; work-order `effectData.varietyId`. |
| Observation / alert | `planting_window` deadlines with `enablingTool: plant_field`; `outside_catalog_window`; `past_final_planting:…:uninsured`; `crustingStandFactor`/`replantTriggered` readout (`get_field_status`). |
| Ledger / NAV | seed consumed/expensed once at bind; `growingCropValueCents` prices the standing crop with GDD progress; inventory/NAV settle at harvest. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Full window Mar 25–May 5, optimum Apr 5–25 | `catalog/data/crops/potato.json#planting.window`/`optimal_window`; `catalog/crops.ts#cropCalendarWindow` | committed-artifact + source-verified | present |
| RMA final planting day 140 published | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.potato = 140`, merged into `#FINAL_PLANTING_DAYS`; `#finalPlantingDayForCrop` | source-verified | live; `does not silently become a different number` |
| Early/late slopes, steeper late | `timing-curves.ts#PLANTING_SLOPES.potato` (optimum day 105, 0.003 early, 0.008 late), `#CALIBRATED_PLANTING_WINDOWS.potato` (95–115, late tiers 0.008/day from 116) | source-verified | live |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` live | `timing-curves.ts#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor` | source-verified | live |
| `soilTemperatureGate` / `calibratedPlantingSoilTempGate` at 7.2 °C | `timing-curves.ts#soilTemperatureGate`, `#calibratedPlantingSoilTempGate` | source-verified | live; a 7.1 °C seedbed is rejected |
| `finalPlantingCoverage` + `FINAL_PLANTING_VOID_FACTOR = 0.7` | `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `crop-completion.ts#applyPlantCompletion` applies the 0.7 fitness | source-verified | live for post-day-140 planting (`void_uninsured`) |
| Cold seedbed crust/rot/stand kill; late GDD loss, blight/frost exposure | `timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`; `water-rights.ts#frostPlantingGate`; `varieties.ts#remainingSeasonGddForDay`; `phenology.ts#predictedFloweringDayFor` | source-verified | live |
| Replant binds seed, labour, scoped planter and creates a new stand | `registry-work-order-planting.ts` reuses `plant_field`/`start_work_order` with the same machine-capability gate; `scheduler/carry-over.ts#replantTriggered` economics; no separate notice-only path found | source-verified | live through the same plant work-order path (not a distinct "replant" tool) |
| Insurance prevented-planting uses the same calendar | `insurance-engine.ts#policyDeadlineDay`, `#preventedPlantingClaimKey`; `finance/insurance-night.ts` refuses indemnity on unplanted acre | source-verified | live |

No open findings. No runtime planting probe was performed.
