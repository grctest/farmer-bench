# Verification — root and specialty harvest

## No-runtime statement

Runtime was NOT re-probed. No public-dispatcher probe was authorized. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. All claims below are source-derived or committed-artifact only.

## Source checks performed

- Read the assigned prompt, `prompts/consequences/README.md`, non-test `lat.md/*.md` maps (tool-catalog, crop-operations, machinery-labor, finance-night, scoring, state-model), root `README.md` and `CHANGELOG.md` for implementation currency.
- Read `src/farmbench/engine/crop-quality.ts` root, holding, frost, cure, blight, clamp, and advance seams; `src/farmbench/engine/soil-grading.ts` bruise/stone seams; `src/farmbench/engine/crop-completion-harvest.ts` and `src/farmbench/engine/crop-completion.ts` harvest settlement.
- Read `src/farmbench/engine/flower-contract.ts`, `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/flower-enterprise.ts`, and `src/farmbench/engine/infrastructure-assets.ts` cooler gates for cut timing and cold chain.
- Read `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/shop.ts`, `src/farmbench/engine/storage-logistics.ts` root-store seams, `src/farmbench/engine/harvest.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, and `src/farmbench/engine/state/invariants.ts`.
- Confirmed the 36-id equipment catalog contains `potato_harvester_2row`, `beet_defoliator_lifter`, and `flower_cutter`.
- Grep-verified every cited `src/...#symbol` has a matching export before citation; absent or caller-less seams are recorded as MISSING with finding IDs.

## Symbols verified

`checkMachineConfigure`, `headerCoversCrop`, `headerCompatibilityForCrop`, `operatorQualifiedForOperation`, `SPECIALTY_FOR_OPERATION`, `WORK_ORDER_OPERATIONS`, `applyHarvestCompletion`, `applyCropWorkOrderCompletion`, `harvestDelayDays`, `harvestToInventory`, `stoneBruiseDockagePct`, `stoneDamageProbability`, `potatoBlightProtectantWindow`, `potatoBlightQuality`, `potatoBlightTimingAdjustment`, `potatoCureOutcome`, `potatoFieldCureForecast`, `sugarBeetQuality`, `sugarBeetGradeForMeasuredQuality`, `SUGAR_BEET_QUALITY_BANDS`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `rootHoldingWindowStatus`, `rootHoldingAlerts`, `rootFrostExposureLossPct`, `applyRootFrostExposure`, `specialtyCropBand`, `specialtyCropEconomicsBand`, `produceHoldingLoss`, `advanceStoredCropQuality`, `flowerCutWindowAllows`, `flowerHarvestReady`, `createFlowerCuttingState`, `FLOWER_GRADES`, `FLOWER_STEMS_PER_BUNCH`, `isFlowerCropId`, `isFlowerLot`, `flowerHarvestGrade`, `evaluateFlowerQuality`, `advanceFlowerQuality`, `flowerLotGrade`, `NO_COOLER_TEMPERATURE_C`, `NO_COOLER_RH_PCT`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `buildFlowerCoolerStructure`, `settleFloristDemand`, `floristDemandCapBunches`, `flowerEnterpriseBudget`, `rootOccupancyCwt`, `rootStructureConditionFactor`, `fundRootStore`, `nextRootStructureId`, `storageCapacityAvailable`, `consumeInventoryQuantity`, `transferGrainLot`, `applyMachineWear`, `breakdownHazard`, `machineGrounded`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `orderParts`, `openRepairJob`, `completeRepairJob`, `assertLotSaleable`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `buildObservation`, `runTick`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Wear, repair debt, lot grade/contamination, holding clocks, clamped roots, cooler state, cull history, demand standing, and receivables persist across tick, phase, and day-365 rollover; no reset seam was found.
- Deterministic lot ids, harvest-delay stamps, grade-band math, and single-shot completion/demand keys make Night, completion, and replay settlement exactly-once.

## Seed and ruleset identity

Seeds 1, 2, 3; standard ruleset; observability full; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 for clamp/cellar carryover); realism_v1 for zoned fields. Identity is declared, not executed.

## Unverified items

- Live dispatcher reachability, Night ordering under a running clock, and actual notice rendering were not executed.
- Fire/spill, defoliation-timing, custom-hire-expedite, specialist-cleaning, and stone-strike-damage behaviors are unverified because the seams are absent or caller-less (see findings F-08-01 through F-08-05).
- Exact retail fee/fuel/labour magnitudes remain provisional catalog values, not field-calibrated economics.
