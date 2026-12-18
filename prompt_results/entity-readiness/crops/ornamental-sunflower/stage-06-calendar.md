# Stage 6 — Planting calendar: right, too early, too late

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | calendar and final-planting facts published by guide |
| Reachable | pass | `start_work_order operation=plant` plus `replant` path |
| Executed | pass | date/soil-temp/final-planting factors applied at completion |
| Effective | pass | yield fitness, insurance coverage and stand establishment move |
| Observable/recoverable | pass | crust/replant advice, final-planting override enabling tool |
| Settled/durable | pass | stand, seed consumption and history survive year |
| Repeatable/economical | pass (static) | replant rebinds seed/labour/machine and creates a new stand |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Planting window & optimum | `sunflower_flowers.json#planting.window` (May 1–Jun 15), `#optimal_window` (May 10–30) | source-verified |
| Date-yield slopes and soil-temp gate | `timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified |
| Final planting / void factor | `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` | source-verified |
| Too-early crusting / stand kill | `timing-curves.ts#crustingStandFactor`, `#crustingEmergenceLossFraction`; `applyPlantCompletion` seedbed factor | source-verified |
| Too-late heat/frost/cut-outside-horizon | `timing-curves.ts#floweringHeatYieldFactor`; `flower-contract.ts#flowerCutWindowAllows` converts windows to run days; 365-day bound in `#predictedFloweringDayFor` | source-verified |
| Replant rebinds resources | `applyPlantCompletion` `replanting` branch (latest completed order scans backwards); `registry/scheduler.ts#replant` path | source-verified |
| Prevented-planting insurance uses same calendar | `finalPlantingCoverage(...effectData.finalPlantingOverride)` in `applyPlantCompletion`; insurance paths share the same gate | source-verified |

## Complete trace

- **Public tool/action + schema:** `start_work_order operation=plant` (`registry-work-orders.ts`), `replant` flag, `finalPlantingOverride`, `seedLotId`, `varietyId`, `seedUnits`, `populationFactor`; `get_planting_thermal_advice`, `get_replant_advice`.
- **Registration & availability:** planted in M/A/E; seed SKU and cash required; work order binds or queues before seed consumption (resolved item).
- **Handler:** `applyPlantCompletion` validates seed rate/population consistency, computes `plantingFitness`, `lateInsuranceFactor`, `seedQuality`, `setupFactor`, `seedbedFactor`, `finalStandFraction`, and creates `createCropStand` with a `flowerCutting` ledger.
- **Engine mutation:** new stand with `yieldPotentialPerAcre`, `flowerCutting`, `valuation` (annual, reference 900¢/bunch); field compaction/weed seedbank; seed lot consumed.
- **Scheduler/Night caller:** work-order completion settlement; agronomy tick advances GDD only while trafficable.
- **Persisted state & invariants:** `flowerCutting.cutsThisYear = 0`, `cycleStartYearIndex/Day`; invariant validates the ledger (state/invariants.ts:1141–1177).
- **Observation/alert:** thin-stand/crust/replant alerts; `get_crop_guide.finalPlantingDay`, `catalogWindow`, `windowRunDays`.
- **Ledger/NAV settlement:** seed purchase and labour postings; growing-crop valuation `growingCropValueCents` marks the stand (stage 13).
- **Exact source symbols:** `timing-curves.ts#PLANTING_SLOPES`, `#finalPlantingCoverage`; `crop-completion.ts#applyPlantCompletion`; `flower-contract.ts#createFlowerCuttingState`.

## Findings

None at this stage. The three cut windows (Jul 5–25, Aug 5–25, Sep 5–25) all fall inside one 365-day horizon, so an on-time May planting leaves room for a bloom cut.

**Stage verdict: fully functional.**
