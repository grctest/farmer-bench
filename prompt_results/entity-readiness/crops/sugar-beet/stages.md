# Stage summary — sugar beets

| # | Stage | Verdict | Key source symbols |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Functional (source-side) | `loadCropCatalog`, `CROP_IDS`, `seedPopulationForCrop`, `get_crop_guide` |
| 2 | Site and soil | Functional (source-side) | `soilClassYieldMultiplier`, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`, `stoneQualityFactor`, `ROTATION_INTERVAL_YEARS`, `PLOW_OBLIGATION_HISTORY_MARKERS` |
| 3 | Nutrition | Functional (source-side); unit drift F-09 | `fertilizerNutrientApplication`, `cumulativeBetaUptake`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest`, `nitrogenStressFactor`, `dailyDenitrificationLossKgHa`, `nutrientMassBalance` |
| 4 | Weather and climate | Functional (source-side) | `gddForDay`, `cropKillGates`, `crustingEmergenceLossFraction`, `replantTriggered`, `WATER_STRESS_KY`, `frostHarvestGate` |
| 5 | Management practices | Partially functional (F-07) | `beet_defoliator_lifter`, `harvestImplementCoversCrop`, `machineCapabilityVerdict`, `plantingSeedbedFactor`, `sprayCoverageEfficacy` |
| 6 | Planting calendar | Functional (source-side) | `CALIBRATED_PLANTING_WINDOWS`, `calibratedPlantingYieldFactor`, `FINAL_PLANTING_DAYS`, `FINAL_PLANTING_VOID_FACTOR`, `replantEconomics` |
| 7 | Growth and monitoring | Partially functional (F-06) | `createCropStand`, `stageForStandGdd`, `advanceCropStandTick`, `dailyQualityProduct`, `sugarBeetQuality` |
| 8 | Harvest timing | Broken economics (F-01) | `harvestWindowBlock`, `harvestDelayDays`, `sugarBeetQuality`, `applyRootFrostExposure` |
| 9 | Harvest execution and grading | Functional; premium band unreachable (F-02) | `harvestQualityOverlay`, `harvestToInventory`, `machineCapabilityVerdict` |
| 10 | Sale economics by grade | Partially functional (F-02/F-03) | `settledLotPriceCents`, `GRADE_DISCOUNTS`, `contractSettlementMode`, `settleDueForwardContracts` |
| 11 | Storage / clamp | Partially functional (F-04/F-05) | `sugarBeetStorability`, `rootHoldingDays`, `advanceStoredCropQuality`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` |
| 12 | Unsellable / failed output | Functional (source-side) | `cropQualityRefusal`, `contractSaleMode`, `refusedLotDisposal`, `assertStateInvariants` |
| 13 | Profit, invariants, repeatability | Not verified (no probe) | `scoreFarmRun`, `assertStateInvariants`, `PLOW_OBLIGATION_HISTORY_MARKERS` |
