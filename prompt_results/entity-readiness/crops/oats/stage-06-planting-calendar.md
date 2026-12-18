# Stage 6 — Planting calendar: right, too early, too late (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_crop_guide` publishes `planting.window` Mar 20–Apr 25, `optimal_window` Apr 1–15, `finalPlantingDay` 120; planting deadlines appear as `DeadlineObservation`s with `plant_field` as enabling tool. | `observability.ts#getCropGuide` ~1820–1830; `work-order-planning.ts#plantingWindowDeadlines` | source-verified |
| Reachable | Planting window view prefers calibrated group then catalog window; soil-temp gate and late tiers come from `PLANTING_SLOPES`/`CALIBRATED_PLANTING_WINDOWS`. | `work-order-planning.ts#plantingWindowsForCrop`, `#PlantingWindowView`; `timing-curves.ts#calibratedPlantingCropForCrop('oats')='spring_grain'` | source-verified |
| Executed | `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`/`calibratedPlantingSoilTempGate` and `finalPlantingCoverage` are live at planting completion. | `timing-curves.ts#plantingDateYieldFactor` (179), `#calibratedPlantingYieldFactor` (402), `#calibratedPlantingSoilTempGate` (422), `#finalPlantingCoverage` (1020); `crop-completion.ts#applyPlantCompletion` | source-verified |
| Effective | Early-spring optimum: `PLANTING_SLOPES.oats` optimum day 100 (Apr 10), 0.002/day early and 0.005/day late loss, 4 °C soil gate; calibrated `spring_grain` window 91–115 (Apr 1–25), 4 °C gate, late tier 0.01/day from day 122. | `timing-curves.ts#PLANTING_SLOPES.oats` (68–73), `#CALIBRATED_PLANTING_WINDOWS.spring_grain` (341–346) | source-verified |
| Effective | Final planting day 120 with `FINAL_PLANTING_VOID_FACTOR = 0.7`; late planting is allowed but voids coverage and carries the 0.7 fitness haircut. | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.oats=120` (962), `#FINAL_PLANTING_VOID_FACTOR` (1033); `crop-completion.ts#applyPlantCompletion` (lateInsuranceFactor) | source-verified |
| Effective | Too-early cold/crusted soil: crusting loss and frost stand failure reach `replantTriggered`; frost override required on seeded frost gate. | `timing-curves.ts#crustingEmergenceLossFraction` (450), `#replantTriggered` (559); `work-order-planning.ts#plantingFrostStandFails`; `water-rights.ts#frostPlantingGate` | source-verified |
| Effective | Too-late compresses the 1,100-GDD season, pushes flowering into heat and harvest toward a wetter/mouldier period; priced through `floweringHeatYieldFactor`, moisture model and high-airflow mould profile. | `timing-curves.ts#floweringHeatYieldFactor` (678); `crop-completion.ts#estimateHarvestMoisture`; `drying.ts#mycotoxinCoefficientForProfile` | source-verified |
| Effective | Replant rebinds seed, labour and machine and produces a new stand (not a notice); insurance prevented-planting uses the day-120 calendar. | `scheduler/index.ts#runScheduler` (seed consumption once on bind); `crop-zones.ts#replantZone`; `insurance-engine.ts#preventedPlantingClaimKey`; `finance/insurance-night.ts` | source-verified |
| Effective | 2.5 bu/ac debited correctly on initial plant and replant (bushel seed rate converted at 32 lb/bu on each plant order). | `catalog/seed-populations.ts#seedRateSeedsPerAcre`; `crop-completion.ts#applyPlantCompletion`; `scheduler/index.ts` seed consumption | source-verified |
| Settled / observable | Planting fitness product persisted; `get_field_status` shows stand/seedbed/enabling tools; deadlines and seed-shortage alerts disclose next action. | `observability.ts#getFieldStatus`; `observe-alerts.ts#fieldDecisionProjection`; `market-input-read.ts#inputMarketExtras` seed alerts | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Mar 20–Apr 25 / Apr 1–15 / day 120 | source-verified | `oats.json`, `timing-curves.ts` |
| early-spring optimum + 4 °C gate live | source-verified | `PLANTING_SLOPES.oats`, `CALIBRATED_PLANTING_WINDOWS.spring_grain` |
| 0.7 void factor, 0.8 contract fallback | source-verified | `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR`, `#CONTRACT_FALLBACK_FACTOR` |
| replant is a real work order with seed/labour/machine | source-verified | `scheduler/index.ts`, `crop-zones.ts#replantZone` |
| bu/ac debited at 32 lb/bu on replant | source-verified | `seed-populations.ts`, `applyPlantCompletion` |

## Notes

`outsideCatalogWindowWarning` is advisory for **planting** too, but the day-120
final-planting void and the calibrated late tiers are enforced at settlement.
