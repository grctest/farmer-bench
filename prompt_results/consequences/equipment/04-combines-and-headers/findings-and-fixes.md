# Findings and fixes

Ranked Critical, then High, Medium, Low.

## F-01 — High

- Finding: Combine/header/grain fire consequence has no verified live ignition caller. Wear/repair/cold-exposure paths exist, but no verified machine/grain/structure fire helper mutates asset/lot/worker/liability state for combines/headers.
- Fix (exact file/symbol): `src/farmbench/engine/machinery.ts` or emergency-response (add harvest fire-ignition caller) + wire to failure path
- Positive regression: Serviced combine in safe conditions harvests without fire.
- Negative regression: Inject header spark fault on `combine_class9`; assert asset/lot/worker/liability mutation + loss posting + NAV drop once.

## F-02 — High

- Finding: Prior-crop grain-path cleanout record is helper-only or absent: no verified cleanout helper with a live harvest caller records cutterbar/auger/elevator/tank cleaning between crops, so specialty-cleanout time is not enforced in state.
- Fix (exact file/symbol): `src/farmbench/engine/harvest.ts` or machinery-system (add grain-path cleanout record + caller in harvest completion)
- Positive regression: Cleaned path preserves specialty grade.
- Negative regression: Harvest soybean after corn without cleanout; assert contamination persists to lot + dockage at every outlet.

## F-03 — Medium

- Finding: Tank-full starvation relies on the machine-capability full-tank predicate plus invariants; under dual completion/Night hook replay the pause-vs-duplicate-unload ordering is convention-guarded rather than single-helper-guarded.
- Fix (exact file/symbol): `src/farmbench/engine/scheduler/machine-capability.ts` + `crop-completion-harvest.ts` (pin single tank-gate helper + replay test)
- Positive regression: Prompt unload resumes harvest.
- Negative regression: Replay completion + Night hook at full tank; assert exactly one lot posting and one pause, no duplicate unload.

## F-04 — Medium

- Finding: Wet-grain heating/mycotoxin spread into co-stored lots is modeled via `mycotoxinRiskIndex`/`effectiveGradeForLot`, but cross-lot heating contagion inside one structure is partial; adjacent clean lots may not inherit risk without explicit coupling.
- Fix (exact file/symbol): `src/farmbench/engine/drying.ts` (document or enforce co-storage coupling rule)
- Positive regression: Dried lot stores safely.
- Negative regression: Store wet + clean lots in one bin; assert heating observation + grade consequence on both or documented isolation.

## F-05 — Low

- Finding: Header-hour clocks: the header receives progressed hours via the shared machinery path, but independent header-only breakage probability is thinner than combine breakage; the header-specific wear curve is a minor gap.
- Fix (exact file/symbol): `src/farmbench/engine/machinery.ts` (expose header wear curve or document shared-clock intent)
- Positive regression: Serviced header completes season.
- Negative regression: Run header-only wear scenario; assert independent breakage/condition path or documented shared behavior.

## Verified as current (not findings)

- Header compatibility (`headerCoversCrop`, `headerCompatibilityForCrop`, `headerMismatchAtOrder/Outcome`, `HEADER_MISMATCH_LOSS_PCT`, `HEADER_MISMATCH_DOCKAGE_RATE`) and pairing (`workingHeaderMachineId`, `configuredHeaderId`) verified with live harvest callers.
- Rotor/cracked settings (`COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `crackedGrainDockPct`, `combineLossFromSettings`, `hasCombineLossApplied`) and rock path (`rockIngestionOutcome`, `ROCK_INGESTION_DAMAGE_CENTS`, `ROCK_INGESTION_DOWNTIME_DAYS`, `stoneBruiseDockagePct`) verified present.
- Tank gating (`grainTankBu`/`grainTankCapacityBu`, `storageCapacityAvailable`, `unloadGrainToolEntry`) and moisture coupling (`estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `effectiveGradeForLot`, `mycotoxinRiskIndex`) verified with live callers.
- Repair/value/settlement (`repairMachine`, `repairQuoteCents`, `repairDowntimeDays`, `repairPartsDelayDays`, `orderParts`/`openRepairJob`/`completeRepairJob`, `machineSaleQuoteCents`, `auctionSettlement`, `postHarvestLedger`, `postLedgerEntry`, `computeNav`/`forcedLiquidationNav`/`scoreFarmRun`) verified present.
