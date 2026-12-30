# 6. Planting calendar: right, too early, too late

## Scope

Mar 15–Apr 15 window, Apr 1–15 optimum, final planting day 140, early/late yield factors, soil-temperature gate, coverage voiding, replant, and prevented-planting insurance.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Catalog window | `get_crop_guide`, `plant_field` | `*` | `plantingWindowsForCrop('canola', catalogCrop)` → run days 15–46, optimum 32–46 | guide `plantingWindow`; booking warning outside | n/a | source-verified |
| Planting slope | `plant_field` | `*` | `timing-curves.ts#PLANTING_SLOPES.canola` (optimal day 98 Jan / Apr 8, 0.003 early, 0.006 late, 5 °C gate); `plantingDateYieldFactor` | `stand.yieldPotentialPerAcre` | yield factor | source-verified |
| Calibrated family | n/a | not mapped | `calibratedPlantingCropForCrop('canola') === null`; canola absent from `CALIBRATED_PLANTING_WINDOWS` | fallback to slope path | n/a | source-verified (CAN-A06) |
| Soil-temperature gate | `plant_field` (cold-seedbed warning/quality) | `*` | `plantingSeedbedAssessment` uses 5 °C gate; blocks at zero predicted germination; crust alert uses `soilTemperatureGate` | `stand.seedQuality`, `crustLossPct` | early frost/crust/replant | source-verified |
| Final planting coverage | `plant_field` | `*` | `timing-curves.ts#FINAL_PLANTING_DAYS.canola=140`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR=0.7` | `stand` fitness; `finalPlantingOverride` | 30% fitness haircut or override | source-verified |
| Replant | `plant_field` `replant:true`, `get_replant_advice` | `*` | `REPLANT_TRIGGERS.canola` (threshold 270,000, target 393,250, deadline 115); `replantTriggered`; `applyPlantCompletion` accepts replant | new stand replaces failed/thin stand; seed consumed | replant seed/machine/labour cost | source-verified |
| Prevented planting | `enroll_insurance` | `M/A/E` | `calibrated-finance.ts#RMA_CROP_PROFILES.canola` finalPlantingDay 140, price 1,050, APH 60; `rmaPreventedPlantingFactor` | policy state | indemnity | source-verified |
| Opening phase reachable | `plant_field` phase `*` | all phases | planting is not phase-locked inside the calendar; freshness via soil/weather | clock day | n/a | source-verified |

## Trace

The catalog window is exposed to `get_crop_guide` and to booking warnings. The live planting fitness uses `PLANTING_SLOPES.canola` with the 5 °C cold gate and the 140-day final planting date; `finalPlantingCoverage` voids insurance coverage with a 0.7 fitness haircut past day 140. Too-early cold soil lowers predicted germination, can trigger crusting and the `canolaCrustAlertDeadlineRunDay` replant alert, and a replant via `plant_field replant:true` consumes fresh seed, rebinds resources and produces a new stand. `enroll_insurance` accepts canola with the day-140 prevented-planting profile.

## Findings

- CAN-A06 (Low): canola is missing from the calibrated planting windows; catalog-less `plantingWindowsForCrop('canola')` collapses to a single optimum day (Apr 8) rather than Apr 1–15.
- CAN-A10 (Low): the stand-count verification follow-up replant order is unseeded.
- CAN-A02 (Medium): an unharvested canola stand leaves no carry-over history marker.

## Verdict

**Partially functional.** Window, slopes, cold gate, final date, coverage and replant are source-wired; the calibrated-window family and two edge paths are incomplete. No runtime probe.
