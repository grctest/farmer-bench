# Findings and fixes — root and specialty harvest

## Critical

None verified as Critical (no state corruption, harness crash, money mint, or core-loop blocker found in the traced seams).

## High

### F-08-01 — No implement fire or fuel/hydraulic spill seam (High)

Finding: Wear, breakdown, grounding, fuel burn, reserve stall, and cold exposure are modelled, but no implement fire/fuel event or hydraulic spill with containment, cleanup cost, or soil/water spread to cooler, cellar, worker, and liability state was found.

Exact file/symbol: `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#breakdownHazard`.

Fix: Add bounded fire/spill events with containment/cleanup cost, asset and lot spread, worker-exposure effect, and actionable notices; price cleanup once via the ledger.

Positive regression: Rupture hydraulics or ignite fuel during specialist harvest; verify spill/fire, spread, cleanup cost, and liability post once and are observable.

Negative regression: Operate without incident; verify no fire/spill state and baseline economics.

### F-08-02 — No defoliation-timing consequence seam for beet topping (High)

Finding: Beet scope, quality bands, grade gates, holding, and frost paths exist, but no wrong-defoliation-timing (too early/late topping) function tying top/lift timing to sugar/tare grade was found, so poor topping prices only through generic grade math.

Exact file/symbol: `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`, `src/farmbench/engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS`, `src/farmbench/engine/crop-quality.ts#sugarBeetGradeForMeasuredQuality`.

Fix: Add a bounded defoliation-timing factor read at harvest completion with an alert naming the timing error, ids, deadline, and enabling re-lift action; persist the haircut into grade and buyer price.

Positive regression: Top outside the window; verify timing haircut persists to grade and buyer.

Negative regression: Top in-window; verify full band value for real labour cost.

## Medium

### F-08-03 — Long-lead breakdown has no expedited custom-hire seam (Medium)

Finding: Repair quotes, parts delays, downtime days, and shop jobs are modelled, but with 35-day (potato) and 42-day (beet) acquisition leads there is no expedited custom-hire or replacement path that can preserve the only harvest window, so in-window breakdown deterministically misses.

Exact file/symbol: `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/shop.ts#openRepairJob`.

Fix: Add a bounded custom-hire/replacement path with fee, timing, and availability checks that completes the window at real cost without minting lots.

Positive regression: Break a specialist mid-window and hire custom work; verify window preserved for a posted fee.

Negative regression: Repair without hire outside the window; verify no hire fee and baseline loss.

### F-08-04 — No specialist cleaning/sanitizing removal seam (Medium)

Finding: Soil, tuber, and prior-crop residue cleaning plus flower-bar sanitizing are required by the prompt, but no residue-removal action with a live caller was found; contamination persistence rests on grade math rather than a cleaning recovery.

Exact file/symbol: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`.

Fix: Add a cleaning/sanitizing action that clears a bounded residue state at labour cost, with refusal persisting until cleaned.

Positive regression: Contaminate then clean; verify refusal lifts only after paid cleaning.

Negative regression: Clean units and harvest; verify no contamination flag.

## Low

### F-08-05 — Stone-strike implement damage is generic wear only (Low)

Finding: Stone bruise dockage, damage probability, and ceiling functions price crop loss, but no stone-strike damage to the digger, lifter, or cutting bar with condition loss and downtime was found.

Exact file/symbol: `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `src/farmbench/engine/soil-grading.ts#stoneDamageProbability`, `src/farmbench/engine/soil-grading.ts#STONE_CEILING_BY_CROP`.

Fix: Add a bounded stone-strike damage function with observation, repair cost, and downtime.

Positive regression: Lift stony ground; verify implement condition loss and downtime post once.

Negative regression: Lift clean ground; verify baseline wear only.

## Verified as current (not findings)

- Catalog, scope, configure, header, operator qualification (`EQUIPMENT_OPERATIONS`, `checkMachineConfigure`, `headerCoversCrop`, `headerCompatibilityForCrop`, `operatorQualifiedForOperation`, `SPECIALTY_FOR_OPERATION`, `WORK_ORDER_OPERATIONS`).
- Root damage, holding, frost, cure, blight, clamp, advance (`stoneBruiseDockagePct`, `stoneDamageProbability`, `rootHoldingWindowStatus`, `rootHoldingAlerts`, `rootFrostExposureLossPct`, `applyRootFrostExposure`, `potatoCureOutcome`, `potatoFieldCureForecast`, `potatoBlightQuality`, `potatoBlightTimingAdjustment`, `potatoBlightProtectantWindow`, `sugarBeetQuality`, `sugarBeetGradeForMeasuredQuality`, `SUGAR_BEET_QUALITY_BANDS`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `specialtyCropBand`, `specialtyCropEconomicsBand`, `produceHoldingLoss`, `advanceStoredCropQuality`).
- Flower cut, grade, cold chain, demand (`flowerCutWindowAllows`, `flowerHarvestReady`, `createFlowerCuttingState`, `FLOWER_GRADES`, `FLOWER_STEMS_PER_BUNCH`, `isFlowerCropId`, `isFlowerLot`, `flowerHarvestGrade`, `evaluateFlowerQuality`, `advanceFlowerQuality`, `flowerLotGrade`, `NO_COOLER_TEMPERATURE_C`, `NO_COOLER_RH_PCT`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `buildFlowerCoolerStructure`, `settleFloristDemand`, `floristDemandCapBunches`, `flowerEnterpriseBudget`).
- Root storage, harvest, settlement, resale, ledger, NAV, invariants (`rootOccupancyCwt`, `rootStructureConditionFactor`, `fundRootStore`, `nextRootStructureId`, `storageCapacityAvailable`, `consumeInventoryQuantity`, `transferGrainLot`, `harvestToInventory`, `applyCropWorkOrderCompletion`, `harvestDelayDays`, `assertLotSaleable`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `buildObservation`, `runTick`, `assertStateInvariants`).
