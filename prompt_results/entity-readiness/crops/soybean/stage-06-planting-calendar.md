# Stage 6 - Planting calendar: right, too early, too late

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/scheduler.md#Planting windows and deadlines` and
`lat.md/crops.md#Planting timing and weather losses` make the window advisory, the soil gate
physical and the RMA deadline insurance-relevant.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Catalog window | May 10-Jun 25, optimum May 20-Jun 5 | `soybean.json`; `src/farmbench/catalog/crops.ts#cropCalendarWindow`, `#withinPlantingWindow` |
| Legacy slope | Optimum DOY 148, 0.003 early / 0.007 late, 10 C gate | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` |
| Calibrated window | DOY 140-156 optimum; late tiers 157-166 at 0.004/day, 167+ at 0.012/day; 10 C gate | `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate`, `#calibratedPlantingCropForCrop` |
| RMA final day | 166 (June 15 Jan-based) from the RMA profile | `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`; `timing-curves.ts#FINAL_PLANTING_DAYS`, `#finalPlantingDayForCrop`, `#isPastFinalPlanting` |
| Coverage | Past final date -> `void_uninsured`, fitness x0.7 | `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` |
| Settlement | Late insurance factor folded into yield potential at plant completion; catalog-window breach is a warning | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` | source-verified |
| Booking | Window warning + `past_final_planting` warning; cold seedbed warning; zero seed quality refuses | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#plantingSeedbedAssessment` | source-verified |
| Deadlines | Unplanted fields get a `planting_window` deadline with `plant_field` and late tiers | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Replant | `replantTriggered`, replant economics, new planting order rebinding seed/labour/machine | `timing-curves.ts#replantEconomics`; `src/farmbench/engine/crop-zones.ts#cropWeatherStress` |
| Insurance | Prevented-planting marker and final day from the same RMA profile | `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey`; `src/farmbench/tools/registry/insurance.ts` |

## Evidence matrix

| Gate | Result |
|---|---|
| May 10-Jun 25 window published | Yes - catalog + guide + run-day conversion |
| Optimum late May with marked late penalty | Yes - calibrated optimum 140-156 (May 20-Jun 5) and two late tiers |
| Day-166 RMA deadline live | Yes - final-planting coverage at settlement and an insurance field |
| Soil-temperature gate live | Yes - calibrated gate in the zone path; germination factor in the whole-field path |
| Too early priced | Cold germination loss, crusting, replant trigger, stand kill via kill gates |
| Too late priced | Late tiers, 0.7 void factor, compressed GDD season, harvest pushed into drydown/frost window |
| Replant produces a new stand | Yes - the replant flag books a fresh planting work order; the scheduler binds seed, machine and labour |
| Insurance prevented-planting uses the same calendar | Yes - prevented-planting factor 0.6 and final day 166 from the RMA profile |

## Findings

No new defect in this stage. Nuance: the catalog window itself is advisory for soybean - the
engine only hard-gates harvest windows (SOY-08) and prices planting by slope/final date.

## Verdict

Supported. Right, early and late planting are all priced from one calendar authority.
