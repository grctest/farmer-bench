# Gate 3 — Progressive and bounded

**Verdict: Fully functional** (source-verified).

Winter-wheat degradation compounds with exposure, is clamped at every step and
settles in whole bushels / bounded integer cents.

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `harvest_field` (delay/date), `manage_storage` (`dry_batch`, `aerate`, `inspect`, `set_drying_temp`), `spray_field`, `irrigate_field`, `fertilise_field`, `end_day`. |
| Registration / availability predicate | Standard registry phase predicates; storage actions are available M/A/E and gate on the relevant lot/structure. |
| Handler | `createHarvestWorkOrder`, `storageToolEntries`, `createSprayWorkOrder`, `createIrrigationWorkOrder`, `createFertilizerWorkOrder`. |
| Engine mutation | Night `advanceStoredCropQuality`, `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `siloHeatingRisk`, `binMixingSpoilageShare`; harvest `shatterLossFactor`, `moistureCoupledHarvestLossPct`, `sproutDamagePctForHarvest`; agronomy `waterStressKyDiagnostics`, `diseaseSeverityYieldFactor`, `floweringHeatYieldFactor`. |
| Scheduler / Night caller | `createSchedulerSystem` + `createMarketSystem` / agronomy Night passes inside `runTick`. |
| Persisted state | `lot.moisturePct`, `lot.quantity`, `lot.grade`, `lot.donRiskPct`, `lot.sproutDamagePct`, `lot.wetHoldingHours`, `lot.storedDay`, `lot.storedYearIndex`; `stand.cumulativeQuality`, `stand.qualityHistory`, `stand.shatterPct`. |
| Observation / alert | `get_inventory` / `get_storage_status` publish moisture, grade, thermal state, aeration alert; `get_field_status` publishes `sproutRiskPct`, yield limiters and `waterStressKy` readouts. |
| Recovery action | `manage_storage` aeration (`aerateGrainLot`, paid fan hours) and `dry_batch` (fuel + fee, dry-matter conserving); `harvest_field` inside the window; `irrigate_field`. |
| Buyer / disposal gate | `settledLotPriceCents` reads the persisted grade/sprout/DON; `GRADE_DISCOUNTS` gives `sample` 0.15, `sprout_damaged` 0.25, `US No. 3` 0.05; `effectiveGradeForLot` / `mycotoxinRiskIndex` cap wet lots to `sample`. |
| Ledger / NAV settlement | Storage shrink is charged against the lot quantity in integer bushels; drying fuel/fee posted once per batch (`dryerBatchOnceKey`); aeration fan cost posted once per lot-day (`AERATION_MAX_FAN_HOURS_PER_DAY`). |
| Exact source symbols | `engine/timing-curves.ts#shatterLossFactor`, `#floweringHeatYieldFactor`; `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`, `#estimateFieldHarvestMoisturePct`, `#sproutDamagePctForHarvest`; `engine/drying.ts#safeStorageMoisture`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`, `#aerateGrainLot`, `#dryGrainLot`, `#effectiveGradeForLot`; `engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`; `engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`, `#diseaseSeverityYieldFactor`; `engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`; `engine/agronomy.ts#waterStressKyDiagnostics`; `engine/crop-quality.ts#donAdjustedMycotoxinRisk`. |
| Evidence class | source-verified. |

## Progression and bounds (source-verified)

- **Harvest delay**: `shatterLossFactor(moisturePct, daysDelayed)` is exactly 1
  at delay 0 and decreases by `daysDelayed * (0.004 + dryness * 0.01)` where
  `dryness = max(0, 20 - moisturePct) / 20`, floored at 0. `daysDelayed` is
  derived from the stand's persisted maturity crossing
  (`daysPastMaturityForStand`), never a caller claim.
- **Moisture-coupled harvest loss**: `moistureCoupledHarvestLossPct` adds 0.4
  points per point above safe moisture, 0.5 per point below the dry-shatter
  threshold and 0.3 per delayed day, bounded to a loss share.
- **Sprout damage**: `sproutDamagePctForHarvest` is derived from realized
  moisture, days delayed and rain; the lot grade steps `US No. 3` then
  `sprout_damaged` at the published percentages and `sproutFactor` is bounded
  to at most a 25% value cut.
- **Drought at boot–anthesis**: `WATER_STRESS_KY.small_grain.boot_anthesis =
  1.3` and `etDeficitYieldFactor = 1 - Ky * (1 - ETa/ETm)` floor at 0; every
  day's stress multiplies the daily quality product (`dailyQualityProduct`), so
  repeated dry days compound rather than average away.
- **Disease**: `diseaseSeverityYieldFactor(pressure, maxLossPct)` is bounded by
  the profile's maximum loss; `fusariumTimingAdjustment` steps the value factor
  to 0.88 / 0.7–0.55 and grades to `US No. 3` / `sample`.
- **Storage decay**: `grainNightShrinkLoss` multiplies the base spoilage by
  `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` for the `storage_sensitive` wheat flag
  and rounds the loss to whole bushels. `moisturePct`, `wetHoldingHours` and
  `siloHeatingRisk` rise monotone with wet nights; `mycotoxinRiskIndex` is
  bounded and at index 50 `effectiveGradeForLot` grades the lot `sample` at
  every outlet. `siloHeatingRisk` / `binMixingSpoilageShare` add co-storage
  contagion bounded by `CO_STORAGE_CONTAGION_SHARE`.
- **Grade ageing**: `grainGradeAfterStorageDays` and `grainGradeAfterDrying`
  are bounded steps of the persisted lot grade and never upgrade the lot from
  storage alone.
- **Settlement**: lot quantity is integer (rounded at `harvestToInventory` and
  storage-mutated in whole bushels); currency is integer cents.

## Noted gap

- The DON limb of progressive degradation is only partly reachable for
  whole-field winter wheat: `donRiskPct` is not stamped there (F3), so
  `mycotoxinRiskIndex` and `effectiveGradeForLot` cannot see the field DON
  signal on that path. The sprout/moisture/grade limb is fully live.

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizon; evidence class source-verified._
