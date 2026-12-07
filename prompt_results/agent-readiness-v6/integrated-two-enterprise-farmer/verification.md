# Verification

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## What was verified

- Named symbols exist: `activeDomains`, `FarmState`, `createStandardSystems`,
  `runTick`, `assertStateInvariants`, `FORAGE_CROPS`,
  `applyForageWorkOrderCompletion`, `forageToolEntries`, `evaluateRation`,
  `inputsToolEntries`, `grazeCoverCrop`, `grazePaddock`, `applyNutrients`,
  `pollinationFactor`, `effectiveHives`, `manageBees`, `manageBeesPlace`,
  `fieldPestQuality`, `calculateManureNutrients`, `advanceManureStorageNight`,
  `applyFinishedCompost`, `manureStorageToolEntries`, `manureToolEntries`,
  `applySoilAmendment`, `harvestApiaryHoney`, `honeyGrade`, `sellLivestockProduct`,
  `runScheduler`, `capacityResourcesForState`, `autoResumeDecision`,
  `schedulerToolEntries`, `marketsToolEntries`, `sellSpotLot`,
  `consumeInventoryQuantity`, `scoreFarmRun`, `buildObservation`,
  `driftExposureForPlacement`, `colonyWaterHaulCostCents`, `waterStressKyDiagnostics`.
- Pollination seam: `effectiveHives(state.apiary, …)` is read in agronomy and at
  harvest, so `manage_bees action=place` is persisted and consumed.
- Forage budget: read `forageBudgetClosure` (1500-1592) and `forageAlerts`
  (1594-1649); demand is ration-derived, so F19-02 does not reproduce.

## What was not verified

- No dispatcher proxy/probe, no `bun test`, no check chain, no model provider, no lat CLI.
- No 365-day run; no seed-42 economic outcome; no proof that a specific seam call
  succeeds at runtime.
- Manure nutrient mass balance, honey withdrawal gates, scheduler preemption and
  cross-domain NAV reconciliation were read at cited symbols but not executed.

## rg / grep queries used

- `activeDomains|createStandardSystems|runTick|FORAGE_CROPS|applyForageWorkOrderCompletion|forageToolEntries|evaluateRation|grazeCoverCrop|grazePaddock|pollinationFactor|effectiveHives|manageBeesPlace|fieldPestQuality|calculateManureNutrients|advanceManureStorageNight|applyFinishedCompost|harvestApiaryHoney|honeyGrade|sellLivestockProduct|runScheduler|capacityResourcesForState|autoResumeDecision|sellSpotLot|driftExposureForPlacement|colonyWaterHaulCostCents|waterStressKyDiagnostics`
- `head-day|headDay|forageBudget|headDays`

## Evidence summary

- source-verified: 1 Low (F19-A); F19-01 and F19-02 confirmed resolved.
- committed-artifact: none consulted.
- runtime-probed: none.
- historical: prior notes treated as leads only.
