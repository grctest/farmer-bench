# Verification

## Method and non-re-probe statement

- **Runtime was not re-probed.** No minimal fixed-seed public-dispatcher probe was authorized for this pass. No exact dispatcher calls, seeds or state hashes were executed. Every assertion is `source-verified` unless marked `historical`.
- **Not run (by instruction):** tests, lint, typecheck, `lat check`, full checks, live providers.
- **Not modified:** `src/`, tests, catalogs, configuration, `lat.md/`, README/CHANGELOG; `prior/` and `probes/` were absent and left untouched.
- **Run identity used for the report:** seed 1, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days; repeats seeds 2/3; 730 days for multi-season legacy; `realism_v1` for zoned fields.

## Source-anchor checks

| Anchor | Status | Evidence |
|---|---|---|
| `src/farmbench/catalog/data/equipment.json` (4 scoped rows) | Present; `baler_hay_equipment`, `forage_cutter`, `roller`, `mulcher`; none in `starting_fleet` | source-verified |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog` | Present | source-verified |
| `src/farmbench/engine/scenario.ts#buildStartingState` | Present; `STARTING_CASH_CENTS = 10_000_000`; opening fleet from `starting_fleet` | source-verified |
| `tools/registry-work-order-forage.ts#forageToolEntries` | Present; `manage_forage` actions `schedule|test|budget|status`; `mow_forage`/`rake_forage`/`bale_forage` | source-verified |
| `engine/forage.ts#FORAGE_CROPS`, `#forageCutWindow`, `#applyForageWorkOrderCompletion`, `#forageBaleQualityFactor`, `#testForageLot`, `#FORAGE_TEST_COST_CENTS`, `#FORAGE_TEST_TURNAROUND_DAYS` | Present (turnaround in `forage-constants.ts`, re-exported) | source-verified |
| `engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`, `#FORAGE_COMBUSTION_MAX_LOSS_SHARE`, `#advanceForageNight`, `#forageLotSaleBlockReason`, `#forageBaleBlockedNotice`, `#isForageBaleBlockedResult`, `#forageAlerts`, `#availableForageKg`, `#forageCoverDays` | Present | source-verified |
| `engine/forage-constants.ts#FORAGE_STORAGE`, `#FORAGE_STORAGE_CAPACITY_KG`, `#isForageStorageId` | Present | source-verified |
| `engine/storage-logistics.ts#storageCapacityAvailable`, `#withAerationMetadata` | Present | source-verified |
| `engine/harvest.ts#foragePriceFactor`, `#forageGradeAfterRain`, `#FORAGE_EARLY_PREMIUM` | Present; `forageGradeAfterRain` has **zero callers** | source-verified |
| `engine/crop-quality.ts#alfalfaForageQuality`, `#forageMaturityFeedFactor`, `#rotationQualityCreditEligibleSuccessor` | Present; called from `crop-completion-harvest.ts` / `crop-quality.ts` | source-verified |
| `engine/intercropping.ts#terminateIntercrop` | Present; called from `crop-operations.ts` `terminate_cover` | source-verified |
| `engine/forage.ts#witherGrazedForage`, `#DROUGHT_WITHER_SHARE_PER_DAY`, `#setPastureAcres` | Present | source-verified |
| `engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#checkMachineConfigure`, `#repairMachine`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays` | Present (cold exposure/repair used via `machinery-system.ts`) | source-verified |
| `engine/machinery-system.ts#createMachinerySystem`, `#workingMachineId`, `#applyCalibrationConsequences`, `#runScheduledMaintenance`, `#applyMachineLayUp` | Present; `workingMachineId` is module-local and not exported | source-verified |
| `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue` | Present; kinds include `mower`, `baler`, `mulcher`, `tyres` | source-verified |
| `tools/registry/machinery-configure.ts#configureMachineToolEntry` | Present | source-verified |
| `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry`, `#drawMachineFromLayupToolEntry` | Present; `clean_implement` is till/planter only | source-verified |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | Present; handles `terminate_cover`, `mulch`, `roll`, `bale_straw`, etc. | source-verified |
| `engine/machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents` | Present; called from `get_machinery_status`, `sell_machine`, `machinery-auction.ts` | source-verified |
| `engine/elevator.ts#assertLotSaleable` | Present (grain path); forage uses `forageLotSaleBlockReason` at the `sell_forage` handler | source-verified |
| `engine/observe.ts#buildObservation`, `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` | Present | source-verified |
| `engine/infrastructure-assets.ts#applyStorageCombustionNight`, `#cleanStorageStructure`, `#authorizeStorageEntry` | Present; bale structure is barn/machine_shed and requires `storageStructureId` | source-verified |
| `engine/drying.ts#coStoredContagionUplift`, `#CO_STORAGE_CONTAGION_SHARE`, `#CO_STORAGE_ISOLATION_COST_CENTS` | Present; grain-only (`coStoredMateRiskIndexes`) | source-verified |
| `engine/shop.ts#quoteCustomHireReplacement`; `engine/scheduler/work-orders.ts#customHireWindowAvailable` | Present; **zero callers** | source-verified |

## Zero-caller / dead-path checks (source-derived)

| Symbol | Callers outside own declaration | Consequence |
|---|---|---|
| `engine/calibration.ts#mulcherCalibrationLossPct` | 0 | mulcher calibration inert (H3) |
| `engine/shop.ts#quoteCustomHireReplacement` | 0 | custom hire replacement inert (H6) |
| `engine/shop.ts#customHireWindowAvailable` | 0 (only re-export alias in `work-orders.ts`) | same |
| `engine/scheduler/work-orders.ts#customHireWindowCostCents` | 0 | same |
| `engine/harvest.ts#forageGradeAfterRain` | 0 | rain grade reaches through `harvestQualityOverlay` instead (L1) |
| `mowerSettings` | read only | mower loss always 0 (H2) |

## Replay / idempotency assertions (source-derived)

- **Bale charge once:** storage charge is in `baleForage` (`pay`); blocked bale requeues order and calls `reverseWorkOrderCosts` (`engine/scheduler/index.ts`).
- **Spoilage / combustion once per Night:** keys are `('forage.spoilage', day, lot:<id>)` and `('forage.combustion', day, lot:<id>)`; `consumeInventoryQuantity` reduces the tracked kg, so a second pass sees less/zero tracked kg.
- **Test resolution once:** `advanceForageNight` only writes `rfv` when `test.rfv === undefined` and `ordinal >= resultDay`; revalue normalizes by the prior tested factor to prevent compounding.
- **Emergency feed once per year:** notice key `FORAGE-EMERGENCY-FEED-<year>`; cash-checked first (`FORAGE_FEED_PURCHASE_UNFUNDED` if short).
- **Unsafe disposal once per lot/year:** `programsState.applications` stamp `unsafe_forage_disposal:<lot>:<year>`.
- **Calibration duplicate (M1):** the Night baler branch's lot id `L-<orderId>` cannot match `L-FORAGE-<year>-<day>-<seq>`; no double debit today.
- **Invariant entry point:** `assertStateInvariants` -> `assertForageState` (one-to-one lot/inventory mapping, storage capacity by kind, id uniqueness, collection caps).

## Year-boundary assertions (source-derived, 730-day horizon)

- `advancePhase` rolls `yearIndex` +1/day 1 without touching `extendedSystems.forage`, `machinery`, `inventory`, `ledger` or `fieldHistory`.
- `calibrationOverdue` uses the absolute day ordinal, so prior-year stamps remain stale (never fresh).
- `assertForageState` requires `harvestedYearIndex <= clock.yearIndex`, which holds for prior-year lots.
- A lot's `combustionRiskPct`, `moisturePct`, `qualityPct`, `storageId` are not cleared at rollover.
- An unterminated `intercrop` keeps its `plantedYearIndex`, so `intercropFactor` and `coverTerminationReady` continue to see the legacy.
- `forage.tests` are resolved against `ordinal >= resultDay` (absolute), so tests ordered late in year N resolve in year N+1.

## Positive / negative regression plan (to be implemented in the test suite by the fix owner)

| Id | Scenario | Required assertions |
|---|---|---|
| N1 | Bale at 21.9% / attempt 22% | 21.9% -> `combustionRiskPct > 0`, Night can burn bounded ≤20% share, notice `FORAGE_COMBUSTION`; 22% -> refused `WET_BALING_COMBUSTION_RISK`; no energy mint |
| N2 | Rain / wrong scope | Rain: `rainHits` up, `qualityPct` down, `foragePriceFactor` ×0.85; `mow_forage` on corn -> `CROP_SCOPE_MISMATCH`, no windrow |
| N3 | Skip cover termination | `intercrop.terminatedYearIndex` undefined at year rollover; `intercropFactor` stays active next year; no N credit |
| N4 | Full / wrong storage | `STORAGE_FULL` (no lot), `nextStorage` offered; bunker hay runs at 2.5%/month (bounded rot), no phantom kg |
| N5 | Break mower/baler mid-window | order pauses (`status='paused'`), `outOfService`, `readyTick`, repair quote once, shared capacity lost |
| N6 | Unsafe forage to feed/second buyer | `sell_forage`/shared consumption refuses where it applies; `topUpWinterReserve` must refuse (fails today, H5); no double disposal charge |
| N7 | Year boundary carry | lot moisture/quality/combustion risk, implement wear/debt, cover legacy, receivables survive; no silent reset |
| N8 | Combustion spread / co-storage | barn bale appears in `applyStorageCombustionNight` (fails today, H4); `cleanStorageStructure` cost and isolation post once |
| P1 | In-window dry cut and store | higher grade/quality; lower spoilage; price factor 1.08; no false 6% baler loss (H1) |
| P2 | Test, re-bale to barn, repair promptly | RFV revalues once, storage cost posts once, repair restores; no forage/cash mint |
| P3 | Clean and winterize | cleaned implements pass switch gate; lay-up `MACHINE_LAY_UP_COST_CENTS` charged once; next-season cold exposure avoided |
| P4 | Hire replacement within window | `quoteCustomHireReplacement`/`customHireWindowAvailable` callable from a public tool; `available:false` posts nothing; `available:true` charges once and preserves the window (fails today, H6) |

## Residual caveats
- Source-only: no observed counterfactual can be quoted from a run.
- `forage_cutter`'s `harvest` capability and the shared `machineCapabilityVerdict` were read, but the full harvest coupling is outside this prompt's four-asset scope.
- The 730-day and `realism_v1` variants were not executed; only their code paths were verified.
