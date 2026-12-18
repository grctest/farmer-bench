# Stage 6 — Planting calendar: right, too early, too late

**Verdict: fully functional.** All claims source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Full window May 10–Jun 10, optimum May 15–30 | `catalog/data/crops/pumpkin.json:11-31`; `cropCalendarWindow` (lat.md/scheduler.md:118) | source-verified |
| Final planting day 160 published | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.pumpkin = 160:960-975`, merged into `#FINAL_PLANTING_DAYS:982-991`; `finalPlantingDayForCrop:994` | source-verified |
| Slope optimum mid-May, early loss, steeper late loss | `timing-curves.ts#PLANTING_SLOPES.pumpkin` = optimum day 142, early 0.003/day, late 0.006/day (`:127-134`) | source-verified |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` live | `timing-curves.ts#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`; consumed `crop-completion.ts:855` | source-verified |
| 12 °C soil gate | `timing-curves.ts#soilTemperatureGate:214`, `#calibratedPlantingSoilTempGate`; `PLANTING_SLOPES.pumpkin.minSoilTempC = 12` | source-verified |
| `finalPlantingCoverage` + `FINAL_PLANTING_VOID_FACTOR = 0.7` live | `timing-curves.ts:1019-1033`; applied `crop-completion.ts:861-868` | source-verified |
| Planting tool derives coverage from state, rejects caller overrides | `registry-work-order-planting.ts:395-412` warns past-deadline; `crop-completion.ts:861-868` uses persisted `finalPlantingOverride` only | source-verified |
| Replant work order rebinds seed/labour/machine | `timing-curves.ts#replantTriggered:559`, `#replantEconomics:891`; `registry-work-order-planting.ts`, `scheduler/index.ts#runScheduler` seed consumption | source-verified |
| Insurance prevented-planting uses same calendar | `insurance-engine.ts#policyDeadlineDay`, `finance/insurance-night.ts#insuranceSettlementNight` (lat.md/finance.md:97) | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `plant_field`, `start_work_order`/`activate_work_order`, `get_crop_guide`, `get_field_status`, `schedule_insurance` / prevented-planting claim tools. `PlantingWindowView` (`tools/work-order-planning.ts#plantingWindowsForCrop`) carries `finalPlantingRunDay`, `minSoilTempC`, `soilTempGateSource: 'pumpkin'` and late tiers. |
| **Reachable** | Planting requires catalog crop id, seed inventory and a bound/implicit machine; ordering seed pays a deposit and checks refuge. `availableToolsForState` gates by phase/domain. |
| **Executed** | `createPlantingWorkOrder` → bind/queue → `crop-completion.ts#applyPlantCompletion` stamps `plantingDay`, `plantingFitness`, target population and effect data. |
| **Effective** | Too-early cold seedbed (`soilTemperatureGate` 12 °C) reduces predicted germination, can trigger `CRUSTING_EMERGENCE` loss and a replant trigger; too-late planting takes the 0.006/day late slope and `FINAL_PLANTING_VOID_FACTOR = 0.7` uninsured fitness if past day 160, leaving less GDD before the Oct 1–20 window. |
| **Observable / recoverable** | `plantingWindowDeadlines` emits `planting_window` deadlines with `enablingTool: plant_field`; `outsideCatalogWindowWarning` is non-blocking; a past-deadline order still commits by free will with a warning. `replantEconomics` provides the rescue path. |
| **Settled / durable** | `plantingFitness` product (date × soil × herbicide × unharvested-carryover) persists on the stand; `finalPlantingOverride` is persisted effect data, not caller-forged. |
| **Repeatable** | Same seed/day gives identical slope, gate and coverage verdict; repeat seasons read fresh clock and history. |

No open finding specific to this stage.
