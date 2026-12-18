# Stage 6 — Planting calendar: right, too early, too late

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Window Mar 25–Apr 30, optimum Apr 1–20 | `sugar_beet.json#planting.window`/`#optimal_window`; `observability.ts#cropGuide` (#1826-1827) | committed-artifact + source-verified |
| `PLANTING_SLOPES` optimum early April, steeper late slope, 4 °C gate | `timing-curves.ts#PLANTING_SLOPES.sugar_beet` (#110-118): optimalDay 100, 0.002 early / 0.008 late, minSoilTempC 4 | source-verified |
| Calibrated tier reuses the 4 °C gate and Apr 1–20 band | `timing-curves.ts#calibratedPlantingCropForCrop` (#397), `#CALIBRATED_PLANTING_WINDOWS.sugar_beet` (#378-383), `#calibratedPlantingYieldFactor` (#402), `#calibratedPlantingSoilTempGate` (#422) | source-verified |
| `plantingDateYieldFactor` / `soilTemperatureGate` live | `timing-curves.ts#175`, `#214`; consumed by `crop-completion.ts#applyPlantCompletion` and `field-work.ts` | source-verified |
| Day-130 final-planting deadline and 0.7 void factor | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sugar_beet` (#968), `#finalPlantingCoverage` (#1020), `#FINAL_PLANTING_VOID_FACTOR` (#1033); caller at `crop-completion.ts#862-867` | source-verified |
| Too-early cold soil → crusting, stand kill, replant | `timing-curves.ts#CRUSTING_EMERGENCE` (#440), `#crustingEmergenceLossFraction` (#450), `#REPLANT_TRIGGERS.sugar_beet` (#537-541: 23,000 trigger / 35,750 target / day-125 deadline), `#replantTriggered` (#559) | source-verified |
| Insurance prevented-planting uses the same calendar | `FINAL_PLANTING_DAYS` (#982) shared with the insurance engine; `finalPlantingCoverage` rejects caller overrides in public planting tools | source-verified |
| Replant rebinds seed/labour/machine | Work-order path binds resources before seed consumption (prompt §101); replant advice/status tools use the same trigger and `varieties.ts#remainingSeasonGddForDay` | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `plant_field` (`field-work.ts#291`, with `zoneId`/`zones[]`), `record_crop_plan`, `get_crop_guide` (`observability.ts#1674`), replant-status read, `schedule_*`/work-order activation; closed schemas via `registry.ts#844-905`. |
| Registration / availability | Single registry entries; phase/state gates via `toolsForPhase` (#1037)/`availableToolsForState` (#1054); residual-herbicide plant-back wait anchored to completed spray orders (`application-constraints.ts#carryoverPlantBackMet`). |
| Handler → mutation | `crop-completion.ts#applyPlantCompletion` computes `plantingFitness`, late insurance factor, crusting/stand survival, final-stand fraction (#1025-1026) and opens the stand via `advanceCropStandTick` (#1896). |
| Scheduler / Night caller | Plant work orders bind machine/operator; `scheduler/index.ts` dispatches; `agronomy.ts` accrues GDD only while trafficable and the thermal gate is open. |
| Persisted state / invariant | `CropStand` (plantingDay, population, baseTempC, gddTarget 1,550, stage), `FieldState.plantingFitness`, work-order effect data; invariants validate stand and order state. |
| Observation / alert | `get_crop_guide` publishes both windows and final planting day; `get_field_status` shows planting day/stand; crusting and replant alerts carry the enabling replant tool; the advisory labels distinguish legacy curves from live settlement. |
| Ledger / NAV | Seed and custom-plant costs post once per order; a second season replant is a fresh order with its own seed/labour/machine binding; NAV values the growing crop (`crop-valuation.ts#growingCropValueCents`). |
| Evidence class | source-verified. |

## Right / early / late

- Right (Apr 1–20, soil ≥4 °C): optimalDay 100, no slope penalty, full stand; GDD accrues
  toward 1,550 before the Sep 20 harvest open.
- Too early: sub-4 °C seedbed reduces predicted germination; heavy rain on loam triggers
  `crustingEmergenceLossFraction`; surviving population below 23,000 plants/ac before day 125
  triggers `replantTriggered` and a rebound work order can restore a new stand.
- Too late: 0.008/day late slope plus, past day 130, `finalPlantingCoverage =
  'void_uninsured'` and ×0.7 fitness; remaining-season GDD cannot reach 1,550, so roots are
  still sizing when the Nov 15 harvest window closes.
