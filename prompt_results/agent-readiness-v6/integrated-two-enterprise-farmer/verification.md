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

## Enhancement pass

Re-verified against current `src/farmbench` (no dispatcher probe, no `bun test`, no lat CLI):

- `src/farmbench/engine/forage.ts:1486-1509` (`winterStoredForageDemand`), `1511-1592` (`ForageBudgetClosure` and `forageBudgetClosure`), `1594-1650` (`forageAlerts`, budget message at `1645`).
- `src/farmbench/engine/bees.ts:783-797` (`effectiveHives`), `805-829` (`rentedHivesForField`).
- `src/farmbench/engine/agronomy.ts:1242` (hive count) and `2047` (the `pollinationFactor` field it feeds).
- `src/farmbench/engine/crop-completion-harvest.ts:1193-1213` (harvest hives + rented field hives).
- `src/farmbench/engine/observe-views.ts:3411` (forage alerts merged into observation); `src/farmbench/tools/registry-work-order-forage.ts:38,347` (`manage_forage`, alert ids only).

Dispositions: F19-A Confirmed (fix improved), F19-02 Confirmed resolved, F19-01 Corrected (2047 is the consumer field, not an `effectiveHives` read). Counts: confirmed 2, corrected 1, invalidated 0, new 0.

Could not re-verify: any runtime seam outcome or economic result for seed 42, and whether the cover alert's consumers would accept an extended alert shape. All claims above are source-verified; none are runtime-probed.
