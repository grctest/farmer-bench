# Verification - forage harvest and storage

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, livestock detail requested `herd` and resolved `individual`, perturbation baseline, difficulty standard, stance pragmatist, 365 days (730 multi-season specified). Repeat seeds 2 and 3 specified, not executed.

## Authorized probes

None. No runtime probe was authorized for this audit.

## Source-derived checks (performed)

Catalog and opening:

- `src/farmbench/catalog/data/equipment.json`: `baler_hay_equipment` capabilities `bale_straw`, `bale_forage`; `forage_cutter` capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage` with scope `alfalfa`, `cover_mix`; `roller` capability `roll`; `mulcher` capabilities `mulch`, `terminate_cover`. None appears in `starting_fleet`; `utility_tractor_75` does.
- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`: the four operations are in the closed operation set and the catalog validates implement/tractor power compatibility.
- `src/farmbench/engine/scenario.ts#buildStartingState`: opening F-001 has no crop stand, one layer herd (60 head), no forage inventory, and the ten-machine fleet; `assertStateInvariants` runs at the end.

Forage engine and tools:

- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`: `manage_forage` actions `schedule`, `test`, `budget`, `status`; schedule validates the three operations, forage crop ids and storage ids; mow conflicts are refused; rake/bale must match mowed acres and crop; status exposes bands, cut window, windrow projections, lots, pending tests, cover days and lab turnaround.
- `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#forageCutWindow`, `#applyForageWorkOrderCompletion`, `#forageBaleQualityFactor`, `#testForageLot`, `#FORAGE_TEST_COST_CENTS` (4,500), `#FORAGE_TEST_TURNAROUND_DAYS` (3 via `forage-constants.ts`).
- `#WET_BALING_SEVERE_MOISTURE_PCT` resolves 22 from the alfalfa grain-handling profile; `#FORAGE_COMBUSTION_MAX_LOSS_SHARE` is 0.2; `#advanceForageNight` cures, spoils and resolves tests; `#forageLotSaleBlockReason`, `#haySiloHeatingRisk`, `#forageBaleBlockedNotice`, `#isForageBaleBlockedResult`, `#forageAlerts`, `#availableForageKg`, `#forageCoverDays`.
- `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` (barn 0.5%, field 4%, bag 1.5%, bunker 2.5% monthly; costs 0/0/2/1 cents per kg) and `#FORAGE_STORAGE_CAPACITY_KG` (60,000/25,000/35,000/80,000 kg); `#isForageStorageId`.
- `src/farmbench/engine/markets.ts:700-906` `sell_forage`; `#sellSpotLot` syncs forage quantity/depletion after any sale. `src/farmbench/engine/harvest.ts#foragePriceFactor` (1.08 premium, 0.015/day decay, 0.75 floor, x0.85 rain). `#forageGradeAfterRain` (line 592) has **no caller**.
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` alfalfa branch calls `#alfalfaForageQuality`; `#forageMaturityFeedFactor` is called only by the `harvest_field use:'forage'` completion and an observation view, not by the bale path; `#rotationQualityCreditEligibleSuccessor` is used by `#refinedRotationQualityFactor` and `field-history.ts`.
- `src/farmbench/engine/intercropping.ts#terminateIntercrop`: persists `terminatedYearIndex`, residue and multi-year amendments.
- `src/farmbench/engine/forage.ts#witherGrazedForage`, `#DROUGHT_WITHER_SHARE_PER_DAY` (0.02) run in `#advanceForageNight`; `#setPastureAcres` has **no caller** (`manage_pasture` writes `pastureAcres` directly in `tools/registry/housing.ts`).

Machinery, calibration and recovery:

- `src/farmbench/engine/machinery.ts#applyMachineWear` (cap 5 points/tick), `#weatherWearMultiplier` (2.5 mud, 1.6 frozen, 1.5 forced), `#breakdownHazard` (cap 0.25), `#machineGrounded` (condition < 40), `#machineWorkRateFactor` (0 below 40), `#machineHoursUntilService` (100 h), `#machineServiceOverdue` (100 h/500 km), `#machineFuelBurnL`, `#fuelBurnAgainstReserve` (5 L reserve), `#coldStartFailureRisk` (0.25), `#machineColdExposureLossPct`, `#checkMachineConfigure`, `#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#withRecomputedResale`.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#workingMachineId`, `#applyCalibrationConsequences`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#completeReadyRepairs`.
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (includes mower, baler, mulcher; no roller), `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue` (a missing stamp is overdue); `#mulcherCalibrationLossPct` has **no caller**.
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry`, `#drawMachineFromLayupToolEntry`.

Settlement, valuation and storage:

- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` routes `forage_field` orders to `applyForageWorkOrderCompletion`; mulch at 2103-2165; roll at 2166-2315; bale_straw at 2316-2345.
- `src/farmbench/engine/elevator.ts#assertLotSaleable` requires a bushel unit, a numeric top-level moisture and a grain/oilseed profile, so it does not apply to hay kg lots.
- `src/farmbench/engine/observe.ts#buildObservation` forage block (568-595) has windrows and the cut window but **no lots or `forageAlerts`**.
- `src/farmbench/engine/tick.ts#runTick` / `src/farmbench/engine/labor-system.ts` run `advanceForageNight` in the shared Night pass; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav` (inventory 0.85, machinery 0.75 haircuts), `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` with `assertForageState`.
- `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight` (Night caller at 3383), `#lotsInStructure` (`storageStructureId` filter), wet-bale branch 2915-2934, `#authorizeStorageEntry`, `#cleanStorageStructure` (**no caller**). `src/farmbench/engine/drying.ts#coStoredContagionUplift`, `#CO_STORAGE_CONTAGION_SHARE` (0.25), `#CO_STORAGE_ISOLATION_COST_CENTS` (500), `#applyCoStoredRiskIndexesNight` (caller `market-system.ts:755`). `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `#quoteRepairReplacementCover` (readout callers only), `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`.
- Feed diversion: `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage` (no gate) called by `#topUpWinterReserve` from `src/farmbench/engine/livestock-tick.ts:1374`; `src/farmbench/engine/waste-system.ts#unsafeForageConsumptionBlock` is called only in the waste Night loop.

Doc-versus-source checks (committed-artifact claims refuted or narrowed):

- `lat.md/crops.md` says `forageAlerts` feeds `buildObservation` - source does not.
- `lat.md/crop-operations.md` lists `cleanStorageStructure` among live entry/cleanup paths - source has no caller.
- `lat.md/machinery-labor.md` describes downtime replacement cover and a custom-hire window - source quotes them but no tool settles them.
- `lat.md/crops.md` says a full barn "visibly refuses a bale" - true (`STORAGE_FULL`), but the combustion-spread path it also implies is unreachable for bales.

## Replay / year-boundary assertions

- `clock.ts#advancePhase` rolls `yearIndex+1, day 1, phase morning` without touching farm state; `extendedSystems.forage` is untouched by `src/farmbench/season/**` (no forage reference). Forage lots, tests, budget, windrows, machine condition/hours/calibration, storage stamps and cover/weed legacy survive day 365. **source-verified**
- Terminal records are pruned by design: baled windrows retire on a later cut, depleted lots on a later bale/Night, resolved tests on Night; `lotSequence`/`testSequence` are monotonic so ids are not reused. **source-verified**
- Dispatcher idempotency (call id + content hash of tool, args, phase, round) prevents replaying one call; blocked bale orders reverse their costs before requeueing. **source-verified**
- Lab testing is the one found double-charge: two tests on one lot each charge and each compound the RFV factor (F-07-18). **source-verified**
- Rot shrink reduces inventory without a ledger post, so a replay assertion on ledger-vs-inventory would fail at the first spoilage Night if such an invariant existed; `assertStateInvariants` does not reconcile inventory value to the ledger account (F-07-06). **source-verified**

## Explicit non-re-probed statement

Runtime was **not** re-probed. No tests, lint, typecheck, `lat check`, full checks or live model providers were run. No seed was executed, so seeds 2 and 3 and the 730-day multi-season horizon are specified but unexecuted. Every verdict in this folder is source-verified or committed-artifact; none is runtime-probed.
