# Findings and fixes — forage harvest and storage

## Critical

None verified as Critical (no state corruption, harness crash, money mint, or core-loop blocker found in the traced seams).

## High

### F-07-01 — No fuel/hydraulic spill containment or cleanup seam (High)

Finding: Fuel burn, reserve stall (`FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`), and cold-start risk are modelled, but no fuel/hydraulic spill, containment, cleanup cost, or soil/water spread seam exists for mowing/baling work.

Exact file/symbol: `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`.

Fix: Add a bounded spill event with containment/cleanup cost, soil/water spread state, worker-exposure effect, and an actionable notice; price cleanup once via the ledger.

Positive regression: Rupture hydraulics mid-field; verify spill, spread, cleanup cost, and liability post once and are observable.

Negative regression: Operate without incident; verify no spill state and baseline fuel economics.

### F-07-02 — Combustion has no structure/worker liability spread (High)

Finding: High-moisture bale heating and spontaneous combustion are bounded by `FORAGE_COMBUSTION_MAX_LOSS_SHARE` with blocked notices, but no spread to bin/structure damage, worker injury/availability, or liability state was found.

Exact file/symbol: `src/farmbench/engine/forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE`, `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/forage.ts#forageBaleBlockedNotice`.

Fix: Add a bounded combustion-spread function from lot to storage structure, worker exposure/availability, and liability, with an early-warning notice whose enabling tool resolves before mass loss.

Positive regression: Hold a severe-moisture bale; verify structure damage, worker effect, and liability post once alongside mass loss.

Negative regression: Bale dry and store correctly; verify no spread and full value.

## Medium

### F-07-03 — No dedicated custom-hire capacity alternative for missed windows (Medium)

Finding: Repair, lay-up, calibration, and replacement paths exist, but no paid custom-hire work path that preserves the cut window when a cutter or baler breaks was found, so shared-capacity loss always becomes a missed window.

Exact file/symbol: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`.

Fix: Add a bounded custom-hire tool path with fee, timing, and capacity checks that completes the window at real cost without minting forage.

Positive regression: Break a cutter mid-window and hire custom work; verify window preserved for a posted fee.

Negative regression: Repair in time without hire; verify no hire fee and baseline outcome.

### F-07-04 — No residue/contamination removal seam for cutterbar, pickup, drum, and mulcher (Medium)

Finding: Cleaning between crops is required by the prompt, but no prior-crop/chemical-residue removal function with a live caller was found; contamination persistence therefore rests on grade math rather than a cleaning action.

Exact file/symbol: `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/engine/crop-quality.ts#forageMaturityFeedFactor`.

Fix: Add a cleaning action that clears a bounded residue state at labour cost, with refusal/contamination persisting until cleaned.

Positive regression: Contaminate then clean; verify refusal lifts only after paid cleaning.

Negative regression: Clean units and cut; verify no contamination flag.

## Low

### F-07-05 — Roller compaction and mulcher stone-throw lack dedicated damage seams (Low)

Finding: Roller and mulcher work, wear, and breakdown paths exist, but no compaction-from-wet-rolling or stone-strike damage seam with live callers was found, so those misuses price only through generic wear/fuel.

Exact file/symbol: `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`.

Fix: Add bounded compaction and stone-damage functions with observation, repair cost, and field/implements spread.

Positive regression: Roll wet ground or mulch stony residue; verify bounded compaction/damage and repair cost.

Negative regression: Work dry, stone-free ground; verify baseline wear only.

## Verified as current (not findings)

- Forage catalog, cut windows, completion, bale quality, rain pricing, early premium (`FORAGE_CROPS`, `forageCutWindow`, `applyForageWorkOrderCompletion`, `forageBaleQualityFactor`, `foragePriceFactor`, `forageGradeAfterRain`, `FORAGE_EARLY_PREMIUM`).
- Heating, combustion, Night advance, blocks, alerts, cover days, storage caps (`WET_BALING_SEVERE_MOISTURE_PCT`, `FORAGE_COMBUSTION_MAX_LOSS_SHARE`, `advanceForageNight`, `forageBaleBlockedNotice`, `isForageBaleBlockedResult`, `forageLotSaleBlockReason`, `forageAlerts`, `forageCoverDays`, `availableForageKg`, `FORAGE_STORAGE_CAPACITY_KG`, `isForageStorageId`, `FORAGE_TEST_COST_CENTS`, `FORAGE_TEST_TURNAROUND_DAYS`, `testForageLot`).
- Wear, breakdown, grounding, repair, fuel, cold exposure, calibration, lay-up (`applyMachineWear`, `breakdownHazard`, `machineGrounded`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineFuelBurnL`, `fuelBurnAgainstReserve`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `checkMachineConfigure`, `CALIBRATION_KINDS`, `calibrationOverdue`).
- Termination, rotation credit, settlement, resale, ledger, NAV, invariants (`terminateIntercrop`, `rotationQualityCreditEligibleSuccessor`, `applyFieldOperationCompletion`, `assertLotSaleable`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `postLedgerEntry`, `computeNav`, `assertStateInvariants`).
