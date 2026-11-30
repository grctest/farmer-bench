# Verification — forage harvest and storage

## No-runtime statement

Runtime was NOT re-probed. No public-dispatcher probe was authorized. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. All claims below are source-derived or committed-artifact only.

## Source checks performed

- Read the assigned prompt, `prompts/consequences/README.md`, non-test `lat.md/*.md` maps (tool-catalog, crop-operations, machinery-labor, finance-night, scoring, state-model), root `README.md` and `CHANGELOG.md` for implementation currency.
- Read `src/farmbench/engine/forage.ts` cut, completion, quality, Night, block, alert, and test seams; `src/farmbench/engine/forage-constants.ts` storage and turnaround; `src/farmbench/engine/harvest.ts` forage pricing and rain grading.
- Read `src/farmbench/engine/machinery.ts` and `src/farmbench/engine/machinery-system.ts` wear, breakdown, repair, fuel, cold, calibration, and lay-up seams; `src/farmbench/engine/shop.ts` parts/repair jobs.
- Read `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/intercropping.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, and `src/farmbench/engine/state/invariants.ts` coupling and settlement seams.
- Confirmed the 36-id equipment catalog contains `baler_hay_equipment`, `forage_cutter`, `roller`, and `mulcher`.
- Grep-verified every cited `src/...#symbol` has a matching export before citation; absent or caller-less seams are recorded as MISSING with finding IDs.

## Symbols verified

`forageToolEntries`, `FORAGE_CROPS`, `forageCutWindow`, `applyForageWorkOrderCompletion`, `forageBaleQualityFactor`, `foragePriceFactor`, `FORAGE_EARLY_PREMIUM`, `forageGradeAfterRain`, `WET_BALING_SEVERE_MOISTURE_PCT`, `FORAGE_COMBUSTION_MAX_LOSS_SHARE`, `advanceForageNight`, `forageBaleBlockedNotice`, `isForageBaleBlockedResult`, `forageLotSaleBlockReason`, `forageAlerts`, `availableForageKg`, `forageCoverDays`, `FORAGE_STORAGE_CAPACITY_KG`, `isForageStorageId`, `FORAGE_TEST_COST_CENTS`, `FORAGE_TEST_TURNAROUND_DAYS`, `testForageLot`, `witherGrazedForage`, `DROUGHT_WITHER_SHARE_PER_DAY`, `setPastureAcres`, `forageMaturityFeedFactor`, `rotationQualityCreditEligibleSuccessor`, `terminateIntercrop`, `applyFieldOperationCompletion`, `applyMachineWear`, `breakdownHazard`, `machineGrounded`, `machineHoursUntilService`, `machineServiceOverdue`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `checkMachineConfigure`, `headerCoversCrop`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `CALIBRATION_KINDS`, `calibrationOverdue`, `createMachinerySystem`, `orderParts`, `openRepairJob`, `completeRepairJob`, `assertLotSaleable`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `buildObservation`, `runTick`, `assertStateInvariants`.

## Year-boundary and replay assertions (source-derived)

- Wear, hours, calibration, repair debt, lot moisture/grade, combustion/rot loss, cover/weed legacy, storage stamps, and receivables persist across tick, phase, and day-365 rollover; no reset seam was found.
- Deterministic lot ids, blocked-result stamps, test turnaround, and single-shot completion keys make Night, completion, and replay settlement exactly-once.

## Seed and ruleset identity

Seeds 1, 2, 3; standard ruleset; observability full; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 for multi-season legacy); realism_v1 for zoned fields. Identity is declared, not executed.

## Unverified items

- Live dispatcher reachability, Night ordering under a running clock, and actual notice rendering were not executed.
- Spill containment, combustion-to-structure/worker liability, custom-hire capacity, and residue-cleaning behaviors are unverified because the seams are absent or caller-less (see findings F-07-01 through F-07-04).
- Exact retail fee/fuel/labour magnitudes remain provisional catalog values, not field-calibrated economics.
