# Verification — feed and milking equipment

Source-only audit. No runtime behavior was re-probed: no tests, lint, typecheck,
`lat check`, full check chains, providers, or public-dispatcher calls were executed.
All checks below are static source reads with caller verification. No hashes are
recorded because no probe ran.

## Run identity

Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario per catalog starting fleet
(no dairy machines; opening herd `H-001` layer); observability `full`; herd detail;
baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon
(730 days for carryover; `realism_v1` only where its extra seams matter).

## Source checks performed

- Catalog rows for `tmr_mixer`, `milking_parlor`, `bulk_tank` read in
  `src/farmbench/catalog/data/equipment.json`: capabilities (`construct`), mounts,
  power requirement (75 hp mixer), stalls (6), milk capacity (2000 L), leads
  (7/28/14 days), prices — confirmed. Absence from `starting_fleet` confirmed.
- Opening herd `H-001` layer and `dairy_cow` in animal catalogs confirmed via
  `src/farmbench/engine/scenario.ts#buildStartingState` and animal catalog data.
- Ration: `TMR_COMPONENTS`, `RATION_PRODUCTS`, `SPECIES_RATIONS`, `evaluateRation`,
  `herdRationStatus`, `FEED_HAZARD_CODES`, `feedHazardFromCatalog`,
  `assessFeedHazard`, `rationSwitchPenalty`, `sortingWastePct`, `assessBunkSpace` —
  all read with callers in `livestock-ration.ts` / `livestock-husbandry.ts` /
  `livestock-nutrition.ts`.
- Husbandry: `ROUTINE_PROCEDURES`, `applyRoutineProcedure`, `stockOperatorQualified`,
  `husbandryProcedureScore` — read with registry callers.
- Dairy: `dailyMilkKg`, `missedMilkingFactor`, `milkAndBlock`, `deriveMilkComponents`,
  `milkGrade`, `MILK_SCC_THRESHOLDS`, `mastitisSccUplift`, `milkSccDiscountFactor`,
  `milkSettlementMultiplier`, `milkSettlementValueCents`, `milkSpoilageShare`,
  `dairyTankTick`, `nextTankTempC`, `headWeightedTankTempC`, `tankCoolingOk`,
  `BULK_TANK_CAPACITY_L`, `TANK_TEMP_SAFE_MAX_C`, `bulkTankCoolerCapacityCPerTick`,
  `servicedCoolerCapacityCPerTick`, `coolerForHerd`, `bulkTankServiceable`,
  `tankDumpNotice`, `tankDumpShare`, `dumpedMilkLossCents`, `bulkTankObservation` —
  all read in `dairy-operations.ts`; live tick callers confirmed in
  `livestock-tick.ts` (`dairyTankTick` ~line 1284, `tankDumpNotice` ~line 550).
- Health/work: `HEALTH_TASKS`, `scheduleHealthProgramme`, `dueHealthTasks`,
  `recordHealthTaskOutcome`, `herdHealthAlerts`, `HERD_WORK_KINDS`,
  `advanceHerdWorkNight`, `herdWorkCompletionGate`, `herdWorkAlerts` — read with
  Night callers.
- Wear/failure/repair/valuation/settlement: `applyMachineWear`, `breakdownHazard`,
  `machineGrounded`, `GROUNDED_CONDITION`, `repairMachine`, `repairQuoteCents`,
  `repairDowntimeDays`, `checkMachineConfigure`, `createMachinerySystem`,
  `runScheduledMaintenance`, `applyMachineLayUp`, `calibrateToolEntry`,
  `applyCalibrationConsequences`, `resaleValueAtCondition`, `auctionSettlement`,
  `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`,
  `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants` — all read.

## Symbols verified (with live callers)

All symbols listed above were found in `src/` with at least one live caller or
registration; catalog rows are committed-artifacts. Absence claims (F-D1..F-D6, F-D7)
were established by reading the nearest gate/handler and searching for downstream
readers, not by assumption.

## Year-boundary and replay assertions (source-derived, not runtime-proven)

- No caller zeroes condition, hours, service debt, herd health, SCC, contamination,
  spoilage, temperature history, feed hazard, withdrawal or damaged output at day-365
  rollover (source-derived).
- Duplicate scheduler completion, reflection retry, shop completion and replay cannot
  double-post milk, health, feed, repair or NAV effects in the traced seams
  (completion/reflection guards + invariant checks).
- Lay-up is year-scoped and does not mint a phantom next-season slot.
- These assertions are static: they prove the absence of a reset/double-post writer in
  the traced seams, not that a 730-day run succeeds.

## Unverified items

- Actual 365/730-day runtime termination and numerical NAV trajectories (not probed).
- Whether a public dairy-enterprise bootstrap path exists and its exact calls
  (flagged in F-D1; not invented).
- Refused-milk alternate outlets (donation, feed diversion, custom slaughter,
  insurance, salvage, collateral) — gate parity unverified (F-D6).
- Spill/fire writers under different names elsewhere in `src/`; the finding is that no
  caller was found from the feed/milking paths.
- `realism_v1` cohort/individual detail behavior beyond the herd-detail scope.

## Design docs consulted

`lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/machinery-labor.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
`lat.md/navigation.md`, `lat.md/agent-readiness.md`, plus root `README.md` and
`CHANGELOG.md`. `plans/`, `deferred/` and prior audits were not used as current truth.
