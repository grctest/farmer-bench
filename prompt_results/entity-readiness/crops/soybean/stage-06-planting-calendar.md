# Stage 6 — Planting calendar: right, too early, too late

**Outcome:** partially functional (source-verified) — **SB-01 (High)**: the
default zoned planting path ignores the calibrated soybean window and the RMA
day-166 coverage void. Low SB-08 (cold seedbed advisory) and SB-09 (replant
target drift) also apply.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Full window May 10–Jun 25, optimum May 20–Jun 5 | source-verified | `crops/soybean.json`; `catalog/crops.ts#cropCalendarWindow` | pass |
| Calibrated optimum 140–156, late tiers 157–166 @0.4%/day, ≥167 @1.2%/day | source-verified | `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.soybean`, `#calibratedPlantingYieldFactor` | pass |
| Legacy `PLANTING_SLOPES.soybean` optimum 148, early 0.3%/day, late 0.7%/day | source-verified | `engine/timing-curves.ts#PLANTING_SLOPES.soybean`, `#plantingDateYieldFactor` | diverges from calibrated |
| Final planting day 166 (RMA) and void factor 0.7 | source-verified | `engine/calibrated-finance.ts#RMA_CROP_PROFILES.soybean`; `engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` | pass on whole-field; missing on zoned |
| Whole-field planting uses calibrated curve and coverage void | source-verified | `engine/crop-completion.ts#applyPlantCompletion` | pass |
| Zoned planting uses calibrated curve / coverage void | source-verified | `engine/crop-zones.ts#plantZone`; `crop-zone-commit.ts` | SB-01 (fail) |
| Soil temperature gate live for soybean | source-verified | `tools/registry-work-order-planting.ts#plantingSeedbedAssessment`; `crop-zones.ts#validateZonePlant` | warn-only (SB-08) |
| Replant triggers: threshold 65,000, target 135,000, deadline 161 | source-verified | `engine/timing-curves.ts#REPLANT_TRIGGERS.soybean`, `#replantTriggered`; `crop-zones.ts#cropWeatherStress` | target drift (SB-09) |
| Replant is a new work order rebinding seed/labour/machine | source-verified | `tools/registry-work-order-planting.ts` (`REPLANT_REQUIRED` → `replant:true` order); `crop-zone-commit.ts#replantZone` | pass |
| Insurance prevented planting uses the same day-166 calendar | source-verified | `engine/insurance-engine.ts#rmaFinalPlantingDay`; `engine/calibrated-finance.ts#RMA_CROP_PROFILES.soybean` | pass |

## End-to-end trace

- **Tools**: `plant_field` (whole-field and zone scoped), `get_crop_guide`,
  `get_field_status`, `get_replant_advice`; planting-window deadlines are
  emitted through `work-order-planning.ts#plantingWindowDeadlines`.
- **Reachability**: planting is blocked when not trafficable
  (`FIELD_NOT_TRAFFICABLE`) unless an explicit override; replant requires a
  new order.
- **Handler**: whole-field `applyPlantCompletion` computes
  `calibratedPlantingYieldFactor` + `finalPlantingCoverage`; zoned
  `plantZone` computes legacy `plantingDateYieldFactor` only.
- **Mutation**: plantingFitness persists on the stand and prices
  `yieldPotentialPerAcre`; replant overwrites the failed/abandoned stand.
- **Observation**: `get_crop_guide` returns `finalPlantingDay: 166`,
  `plantingWindow`/`optimalWindow`; `get_replant_advice` returns
  `crustingEmergenceLossFraction`, population vs trigger and feasibility.
- **Settlement**: planting date loss reaches yield through
  `yieldPotentialPerAcre`; the coverage void factor multiplies whole-field
  only.

## Notes

- Because opening fields carry two zones, the zoned path is the default live
  path for a new run. SB-01 therefore changes a default soybean season, not
  merely a legacy path.
- The prompt says "`PLANTING_SLOPES` should give an optimum near late May with
  a marked late penalty"; it does (day 148), but it disagrees with the
  calibrated curve/catalog window.

