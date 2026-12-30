# 7. Growth and monitoring

## Scope

Planted → emergence → vegetative → flowering → pod fill (`grain_fill`) → mature, 1,100 GDD at base 5, `createCropStand`, `gddForDay`, `stageForGdd`/`stageForStandGdd`, `advanceCropStandTick`, `effectiveGddForDay`, `photoperiodFactor`, `vernalizationProgress`, `dailyQualityProduct`, and field-status observations.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / observation | Registration / availability | Handler → engine | Persisted state | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Stand creation | `plant_field` → `plant_crop` completion | `*` | `phenology.ts#createCropStand` (catalog GDD, `vernalizationIncluded:false`) | `field.cropStand` | n/a | source-verified |
| GDD advance | agronomy tick | automatic | `agronomy.ts#quarterlyCropGdd` → `gddForDay`; `effectiveGddForDay`; `advanceCropStandTick` | `stand.gddAccrued`, `qualityHistory` | yield via `biologicalYield` | source-verified |
| Stage ladder | `get_field_status` | observation | `stageForGdd` / `stageForStandGdd` (`STAGE_GDD_FRACTIONS`; `grain_fill` = pod fill; `stageAliasMap` maps "pod fill") | `stand.stage` | harvest maturity gate | source-verified |
| Vernalization | n/a | automatic | canola `vernalization_included:false`; `vernalizationProgress` irrelevant; only winter wheat sets it | no `vernalizationHours` for canola | n/a | source-verified |
| Photoperiod | n/a | automatic | `phenology.ts#photoperiodFactor`; spring canola day-neutral | no long-day scaling | n/a | source-verified |
| Daily quality product | agronomy tick | automatic | `dailyQualityProduct` geometric product; `advanceCropStandTick` closes daily integral | `stand.cumulativeQuality` | harvest yield/grade | source-verified |
| Field observation | `get_field_status`, `get_observation` | observation | `observability.ts` field view | publishes stage, GDD, `predictedFloweringDay`, `floweringProjection`, `frostRisk`, `waterStressKy`, `etDeficitFactor`, `pollination`/deficit, `rotationPathogenPressure`, `sclerotiniaPressure`, `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`, `next enabling tool` | n/a | source-verified |
| Lagging stand alert | `get_field_status`/alerts | observation | `observe-alerts.ts` crust/shatter/flowering alerts | alert + `enablingTool` | n/a | source-verified |

## Trace

`createCropStand` opens a canola stand from the catalog GDD target with no vernalization requirement; every tick advances GDD only when the seedbed is trafficable and the thermal gate is open, and folds stress into `dailyQualityProduct`. `get_field_status` publishes population, stage, GDD accrued, predicted flowering and maturity (advisory), water/N stress, pollination status, disease pressure (`null` for canola: CAN-A01), crusting/replant state and the enabling tool. The harvest gate requires the stand to reach `mature` (via `stageForStandGdd`), so an immature canola stand cannot be cut.

## Findings

- CAN-A01 (High): the Sclerotinia pressure readout is `null` for canola and no disease accrues during growth.
- CAN-A02 (Medium): a stand left unharvested across the year boundary leaves no carry-over marker.

## Verdict

**Partially functional.** Stage progression, GDD, stress, quality and observation are source-wired; the disease channel is absent. No runtime probe.
