# Verification — tractors and drawbar implements

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full checks,
live providers, or fixed-seed public-dispatcher probes were executed; no calls were
made and no hashes exist. Every claim below is source-derived.

## Source checks performed

- Catalog: read `src/farmbench/catalog/data/equipment.json` machine rows for the six
  assets (ids, kinds, mounts, power/required power, widths 3.7/4.6/3.0 m, speeds,
  capabilities `transport_machine`/`till`, tanks 70/250/500 L, burn 7/14/26 L/h, tiers
  T1/T2/T3, lead times 0/7/21 d, prices/used prices) and the starting fleet (opening
  `machineId == equipmentId`; purchased units get generated ids).
- Engine: `machinery.ts` (service intervals, grounding, wear, hazard/roll, repair
  quotes/delays/gains/NAV-netting, sale/auction, fuel reserve/burn, cold start/exposure,
  configure checks, factory options, weight uplift); `machinery-system.ts`
  (tick application, reserve/cold/breakdown alerts, `completeReadyRepairs`,
  `applyCalibrationConsequences`); `calibration.ts` (kinds `tyres` +
  `cultivator_depth`, 8%/3% uplifts, bounded stack, never-calibrated = overdue);
  `tillage-policy.ts` + `soil-grading.ts` (compaction/residue/seedbed settlement);
  `crop-operations.ts` (`machinePhysicsForOrder`, `applyFieldOperationCompletion`);
  `shop.ts` (parts/jobs/completion); `lender.ts` + `scoring.ts` + `ledger.ts`.
- Tools/registry: `machinery-configure.ts#configureMachineToolEntry`,
  `machinery-logistics.ts#calibrateToolEntry` + `#calibrationKindsForMachine`,
  `machinery-repair.ts#repairToolEntries`, `machinery.ts#machineryToolEntries`,
  scheduler `WORK_ORDER_OPERATIONS` (`till`, `plant`, `transport_machine` among them),
  `createSchedulerSystem`, `operatorQualifiedForOperation`, `autoResumeDecision`.

## Symbols verified (definition + caller read)

`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`,
`MACHINE_SERVICE_INTERVAL_HOURS`, `MACHINE_SERVICE_DISTANCE_KM`,
`machineHoursUntilService`, `machineServiceOverdue`, `GROUNDED_CONDITION`,
`machineGrounded`, `machineWorkRateFactor`, `applyMachineWear`, `breakdownHazard`,
`rollBreakdown`, `machineryNeglectUpliftPct`, `repairMachine`, `repairQuoteCents`,
`dealerRepairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`,
`repairValueGainCents`, `repairNetNavCents`, `machineSaleQuoteCents`,
`auctionSettlement`, `machineFuelBurnL`, `fuelBurnAgainstReserve`,
`FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `machineColdExposureLossPct`,
`checkMachineConfigure`, `MACHINE_FACTORY_OPTIONS`, `machineWeightFuelUpliftPct`,
`CALIBRATION_KINDS`, `calibrationOverdue`, `cultivatorDepthFuelUpliftPct`,
`tyreFuelUpliftPct`, `calibrationFuelUpliftPct`, `compactionUplift`,
`tillagePolicyFor`, `tillagePolicySettlement`, `TILL_SETTINGS_DEFAULTS`,
`WORK_ORDER_OPERATIONS`, `createSchedulerSystem`, `operatorQualifiedForOperation`,
`autoResumeDecision`, `orderParts`, `openRepairJob`, `completeRepairJob`,
`maintenanceDue`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`,
`scoreFarmRun`, `configureMachineToolEntry`, `calibrateToolEntry`,
`calibrationKindsForMachine`, `repairToolEntries`, `IMPLEMENT_INCOMPATIBLE`.

## Design docs consulted

Non-test `lat.md/*.md` files plus root `README.md` and `CHANGELOG.md` as the
implementation map. No status taken from `plans/`, `deferred/` or prior audits.

## Year-boundary and replay assertions (source-derived, not executed)

- Day 365/730: condition, hours, odometer, calibration ordinals, service debt,
  compaction (incl. deep), residue, seedbed stamps, fuel state and missed-window
  liabilities persist; lay-up is year-scoped without phantom slots.
- Retry/replay: duplicate scheduler completion, reflection retry, shop completion and
  replay hit idempotency guards; repair/sale/fuel/soil post once.
- 730-day horizon required for multi-season compaction and debt-carry claims; no
  dispatcher probe was run to exercise them.

## Run identity

Seeds 1/2/3, ruleset `standard`, full observability, herd detail, baseline
perturbation, standard difficulty, pragmatist stance, 365-day horizon (730 for
year-boundary; `realism_v1` where weather seams matter). Opening fleet as in README.

## Unverified items

- Any runtime dispatcher success path (explicitly not probed).
- Cleaning, fire, spill and fuel-contamination mechanics: absent among traced anchors;
  recorded as gaps rather than verified behavior.
- Exact Night tick ordering constants beyond the verified thresholds cited above.
