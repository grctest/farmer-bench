# Stage 6 — Planting calendar: right, too early, too late (pumpkin)

Verdict: **Partially functional**. Window slopes, soil gate, final-planting void factor and frost gate are live; replant rebound stand and pre-commit deadline publication are not. Finding IDs: PF-06, PF-09.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Full window May 10–Jun 10, optimum May 15–30 | Pass | `pumpkin.json:11-31`; `cropCalendarWindow`/`withinPlantingWindow` (`crops.ts#cropCalendarWindow:178`, `#withinPlantingWindow:192`) | source-verified |
| `PLANTING_SLOPES` pumpkin optimum mid-May, early slope 0.003, late 0.006 | Pass | `timing-curves.ts#PLANTING_SLOPES.pumpkin:107-114` (`optimalDay:142`, early .003, late .006); `#plantingDateYieldFactor:138-153` | source-verified |
| `soilTemperatureGate` / `calibratedPlantingSoilTempGate` live | Partial | `timing-curves.ts#soilTemperatureGate:179-191` live; `calibratedPlantingCropForCrop:304-312` returns null for pumpkin so calibrated path not applied (PF-09) | source-verified |
| `finalPlantingCoverage` and `FINAL_PLANTING_VOID_FACTOR = 0.7` live | Pass | `timing-curves.ts#finalPlantingCoverage:782-792`, `#FINAL_PLANTING_VOID_FACTOR:795`; `crop-completion.ts:508-513` applies factor | source-verified |
| Final planting day 160 published before committing | Partial | `FINAL_PLANTING_DAYS.pumpkin:733`; `plantingWindowsForCrop` publishes `finalPlantingRunDay` in `plant_field` result data (`registry-work-order-planting.ts:1102`) — i.e. after the call, not as an observation; `plantingWindowDeadlines` unwired (PF-01/Stage 1) | source-verified |
| Too-early cold soil → crusting, stand kill, replant cost | Partial | `crustingEmergenceLossFraction` generic (`timing-curves.ts:363-390`), `crop-zones.ts:1287-1310`; no pumpkin replant trigger (`REPLANT_TRIGGERS` corn/soybean only) (PF-06) | source-verified |
| Too-late → lost GDD, voided coverage, frost risk | Pass | `plantingDateYieldFactor` late slope; `finalPlantingCoverage` void; `weather.ts#frostHarvestGate` at harvest; `replantFeasibleForDay` (`timing-curves.ts:626-636`) | source-verified |
| Replant work order rebinds seed/labour/machine, new stand | Fail | no pumpkin replant trigger; `replantEconomics` is a published helper with no crop-completion tool path for pumpkin | source-verified |
| Insurance prevented-planting uses same calendar | Pass | `RMA_CROP_PROFILES` merge into `FINAL_PLANTING_DAYS` (`timing-curves.ts:744-753`); `insurance-engine.ts` reads same deadline | source-verified |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (`field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits`), `replant_field` / `terminate_crop` (`terminate_crop` requires `field_id|fieldId`), `get_crop_guide`, `get_field_status`.
- **Registration/availability predicate.** `fieldWorkToolEntries` at `tools/registry.ts:134`; phase gating; `REQUIRED_TOOL_ARGS.plant_field:262-266`; dry_run supported (`field_work` domain).
- **Handler.** `registry-work-order-planting.ts#createPlantingWorkOrder` computes `plantingJanDay`, `finalDay = finalPlantingDayForCrop(crop.id)` (`:149`), `isPastFinalPlanting` (`:155`), frost gate, seed inventory consumption (`:1070-1078`), and returns `plantingWindow` (`:1102`).
- **Engine mutation.** `crop-completion.ts#applyCropWorkOrderCompletion` plants a stand with `soilClassMultiplier`, `plantingFitness` (`:489,581`), applies `finalPlantingCoverage` (`:508-513`) and `FINAL_PLANTING_VOID_FACTOR`.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` activates bound orders; `carry-over.ts#autoResumeDecision` on night pass.
- **Persisted state + invariants.** `stand.plantingDay`, `plantingYear`, `plantingFitness`, `seedQuality`, `populationFactor`, `yieldPotentialPerAcre`, `soilClassMultiplier`; `assertCropStands` (`invariants.ts:568-609`) bounds all.
- **Observation/alert.** `plant_field` result carries `plantingWindow` and `settlementRisk` (`:1103-1111`); `get_field_status` shows `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended` (`:295-297`); no pre-call deadline alert.
- **Ledger/NAV settlement.** Seed cost from inventory or provisional quote (`seedCostCents`, `seedSource` at `:1084-1088`); `growingCropValueCents` (`crop-valuation.ts#growingCropValueCents:42`) values the stand in NAV.
- **Source symbols.** `engine/timing-curves.ts#PLANTING_SLOPES:34`, `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`, `#REPLANT_TRIGGERS:397`; `tools/registry-work-order-planting.ts:149-155,1102`; `engine/crop-completion.ts:508-513`.
- **Evidence class.** source-verified.
