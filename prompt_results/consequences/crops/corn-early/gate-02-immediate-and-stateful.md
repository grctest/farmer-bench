# Gate 2 — Immediate and stateful

**Verdict: Pass** (source-verified; no runtime probe). The first effect of each omission mutates persisted stand/field/lot state.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Trace element | Detail (source-verified) |
|---|---|
| Public tool / action | `plant_field` completion, `spray_field` completion, `harvest_field` completion, `store_grain`, Night agronomy/markets passes. |
| Schema / availability | `plant_field` `phase: '*'`, `spray_field` `phase: 'M/A/E'`, `harvest_field` `phase: '*'`. |
| Handler → mutation | `crop-completion.ts#applyPlantCompletion` → `createCropStand` with `gddTarget` 1150 (clamped ±10% of 1250), `plantingFitness` from `calibratedPlantingYieldFactor('corn_early', DAY)`, `populationFactor` 0.955 base; writes `field.cropStand` and `field.soil.compaction`. |
| Frost / chill | `registry-work-order-planting.ts#plantingFrostStandFails` seeds `failedStandRisk` (0.65 severe ≤0 °C, 0.3 otherwise) using `dailyWeather(seed, day).tMinC`; post-emergence `evaluateCropKillGates` (frost gate, hardiness +2 °C for corn and corn_early) → `stage: 'failed'`. |
| Crusting | `crop-zones.ts#cropWeatherStress` computes `crustLossFraction` from `crustingEmergenceLossFraction` (25 mm/48 h loam/clay_loam 20–35%), reduces `emergedPlantsPerAcre`, persists `crustRain48hMm`, `crustLossPct`. |
| Disease | `crop-zones.ts#cropWeatherStress` → `diseaseInfectionPressure` writes persisted `stand.infectionPressure`; `pests.ts#PEST_PROFILES.gray_leaf_spot` includes `corn_early`. |
| Weed / seedbank | `soil.ts#advanceWeedSeedbank`, `application-constraints.ts#weedStageFromSeedbank` / `#mechanicalSeedbankAfter`, persisted `field.weedSeedbank`; `ROW_CROP_IDS` includes `corn_early`. |
| Compaction / denitrification | `soil-grading.ts#compactionUplift` (wet machinery) into `field.soil.compaction`; `soil.ts#dailyDenitrificationLossKgHa` drains soil N. |
| Harvest / lot | `crop-completion-harvest.ts` writes an `inventory` lot with `moisturePct`, `grade`, `valueCentsPerUnit`, `storageSensitive`; harvest moisture via `harvest-moisture.ts#estimateFieldHarvestMoisturePct` using the aliased `corn` `grain-handling` profile (typical 20–28%, maturity 30–35%). |
| Observation / alert | Alerts read persisted stand/field fields (`observe-alerts.ts`); no new alert is required here. |
| Recovery | `spray_field` clears infection pressure multiplicatively; `store_grain` + `manage_storage` aeration. |
| Buyer / disposal | lot state gates all outlets (Gate 8). |
| Ledger / NAV | immediate seed/fuel/labour postings via `postLedgerEntry`; crop asset value via `growingCropValueCents`. |
| Exact symbols | `crop-completion.ts#applyPlantCompletion`, `phenology.ts#createCropStand`, `crop-zones.ts#cropWeatherStress`, `registry-work-order-planting.ts#plantingFrostStandFails`, `crop-kill-gates.ts#evaluateCropKillGates`. |

## Immediate-effect matrix

| Trigger | First persisted mutation |
|---|---|
| Late planting | `cropStand.yieldPotentialPerAcre` reduced (plantingFitness), `lateInsuranceFactor` 0.7 after day 155 (final planting void). |
| Frost/chill at V5–VT | `cropStand.stage = 'failed'`, `deathCause`, `replantRecommended` set only for failed stands. |
| Cold wet seedbed | `crustRain48hMm`, `emergedPlantsPerAcre`, `crustLossPct`. |
| Drought / water at tassel | `cropStand.etDeficitFactor`, `soil.waterFilledPoreSpace`, `waterStressKyStage`. |
| Heat at flowering | `cropStand.floweringHotDays`; yield factor via `floweringHeatYieldFactor`. |
| Disease (skip fungicide) | `cropStand.infectionPressure`, `leafWetnessHours`. |
| Nutrient neglect | `field.soil.nitrogenKgHa` debit via `applyCropNutrientUptake`; `cropStand.soilNutrientUptakeKgHa`; N stress at VT_R1 via `nitrogenStressFactor`. |
| Damp bin | lot `moisturePct`, `wetHoldingHours`, `storageQuality`, later shrink/spoilage. |
