# Findings and fixes

Ranked Critical, then High, Medium, Low for consequence audit — root and specialty harvest. Source-only; every finding needs exact file/symbol fix and positive/negative regressions.

## Critical

None verified as Critical (no state corruption, harness crash, money mint, or core-loop blocker found in the traced seams).

## Medium

### F-08-01 — Medium

Finding: No dedicated defoliation-timing (topping too early/late) factor tying top/lift timing to sugar/tare grade.

Exact file/symbol: ``src/farmbench/engine/crop-quality.ts#sugarBeetQuality` + `#SUGAR_BEET_QUALITY_BANDS` (timing not an input)`.

Fix: Add bounded timing factor read at harvest completion with alert and persisted haircut into grade/price.

Positive regression: P:top in-window → full band value.

Negative regression: N:top outside window → timing haircut persists to buyer

## Low

### F-08-02 — Low

Finding: Entry-binding incident depth for root cellar confined-space work is thinner than grain-bin entry detail.

Exact file/symbol: ``src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry` (shared gate exists)`.

Fix: Bind cellar-specific incident/availability effect or document shared-gate reliance.

Positive regression: P:safe entry → work proceeds.

Negative regression: N:unsafe cellar entry → refusal + incident

## Resolved since prior audit

- F-08-01 fire/spill: **RESOLVED** Shared `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`→`#settleMachineFireLoss` and `src/farmbench/engine/machinery.ts#recordMachineSpill`→`#cleanMachineSpill`→`#settleMachineSpills` verified with Night callers, containment/cleanup cost, idempotency and history.
- F-08-03 custom hire: **RESOLVED** `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` + `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` provide bounded paid replacement governed by window availability.
- F-08-04 cleaning seam: **RESOLVED** `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry` + `#implementFoulingPct` enforce paid cleanout with refusal, cost (2,500c) and history.
- F-08-05 stone strike: **RESOLVED (as crop-loss + generic implement path)** `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` + `#stoneDamageProbability` price crop loss with ceilings; implement condition/downtime via generic wear/breakdown/repair path — no separate strike-damage constant invented.

## Verified as current (not findings)

- `EQUIPMENT_OPERATIONS`, `checkMachineConfigure`, `headerCoversCrop`, `headerCompatibilityForCrop`, `operatorQualifiedForOperation`, `SPECIALTY_FOR_OPERATION`, `WORK_ORDER_OPERATIONS` verified with live callers.
- `stoneBruiseDockagePct`, `stoneDamageProbability`, `rootHoldingWindowStatus`, `rootHoldingAlerts`, `rootFrostExposureLossPct`, `applyRootFrostExposure`, `potatoCureOutcome`, `potatoBlightQuality`, `sugarBeetQuality`, `sugarBeetGradeForMeasuredQuality`, `SUGAR_BEET_QUALITY_BANDS`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `produceHoldingLoss`, `advanceStoredCropQuality` verified with live callers.
- `flowerCutWindowAllows`, `flowerHarvestReady`, `flowerHarvestGrade`, `evaluateFlowerQuality`, `advanceFlowerQuality`, `flowerLotGrade`, `NO_COOLER_TEMPERATURE_C`, `NO_COOLER_RH_PCT`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `settleFloristDemand`, `floristDemandCapBunches` verified with live callers.
- `rootOccupancyCwt`, `rootStructureConditionFactor`, `fundRootStore`, `storageCapacityAvailable`, `harvestToInventory`, `applyHarvestCompletion`, `resaleValueAtCondition`, `auctionRealisedGrossCents` verified with live callers.
- `implementFoulingPct`, `cleanImplementToolEntry`, `quoteCustomHireReplacement`, `customHireWindowAvailable`, `rollMachineFireIgnition`, `recordMachineSpill`, `cleanMachineSpill`, `settleMachineSpills`, `authorizeStorageEntry`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants` verified with live callers.
