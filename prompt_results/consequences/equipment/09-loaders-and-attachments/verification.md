# Verification — loaders and attachments

Source-only audit. No runtime behavior was re-probed: no tests, lint, typecheck,
`lat check`, full check chains, providers, or public-dispatcher calls were executed.
All checks below are static source reads with caller verification. No hashes are
recorded because no probe ran.

## Run identity

Seeds `1`, `2`, `3`; ruleset `standard`; observability `full`; herd detail; baseline
perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 days for
infrastructure persistence; `realism_v1` for zoned field access). Loader ids are not in
the opening starting fleet and must be purchased (0-day lead); opening instances share
`machineId`/`equipmentId`, purchased units receive generated `machineId`s.

## Source checks performed

- Catalog rows for `skid_loader`, `skid_loader_bucket`, `skid_loader_blade`,
  `skid_loader_forks` read in `src/farmbench/catalog/data/equipment.json`:
  capabilities, fuel rates/tanks, widths, leads, prices — confirmed.
- `EQUIPMENT_OPERATIONS` includes `construct`; `MachineSchema` / `parseEquipmentCatalog`
  load the rows — `src/farmbench/catalog/equipment.ts`.
- Configure path: `configureMachineToolEntry` read end-to-end; `checkMachineConfigure`
  refusal branches (`IMPLEMENT_INCOMPATIBLE`) read; intra-group pass-through confirmed
  by the absence of any attachment-suitability reader downstream.
- Work-order path: `WORK_ORDER_OPERATIONS`, `advanceWorkOrder`, `completeWorkOrder`,
  `createOperationWorkOrder` construct branches read.
- Fleet loop: `createMachinerySystem`, `applyMachineWear`, `weatherWearMultiplier`,
  `breakdownHazard`, `machineGrounded` (+ `GROUNDED_CONDITION`), `machineWorkRateFactor`,
  `machineHoursUntilService`, `machineServiceOverdue`, `machineFuelBurnL`,
  `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`,
  `machineColdExposureLossPct`, `machineryNeglectUpliftPct`, `workingMachineId`,
  `applyMachineOdometer`, `runScheduledMaintenance`, `applyMachineLayUp` — all read
  with callers.
- Construct path: `applyStructureConstruction`, `applyInfrastructureConstruction`,
  `INFRASTRUCTURE_ASSET_KINDS`, `CONSTRUCT_CONDITION_GAIN_PCT`,
  `inspectInfrastructureAsset`, `repairInfrastructureAsset`,
  `failedInfrastructureCount`, `infrastructureBlocksField`,
  `advanceInfrastructureNight` — all read with callers.
- Coupling: `applyStructureWeatherDamage`, `applyMachineStormDamage`,
  `applyFloodAssetExposure`, `applyFieldOperationCompletion`, `compactionUplift`,
  infrastructure tool entries (`register_infrastructure_asset`,
  `inspect_infrastructure_asset`, `get_infrastructure_status`, `get_drainage_status`,
  `repair_tile`) — all read.
- Repair/valuation: `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`,
  `repairDowntimeDays`, `resaleValueAtCondition`, `auctionRealisedGrossCents`,
  `machineSaleQuoteCents`, `auctionSettlement`, `orderParts`, `openRepairJob`,
  `completeRepairJob`, `repairToolEntries` — all read.
- Safety/settlement: `fatigueGainForHours`, `workerAvailable`, `settleWorkerPay`,
  `recordViolation`, `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`,
  `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants` — all read.

## Symbols verified (with live callers)

All symbols listed above were found in `src/` with at least one live caller or
registration; catalog rows are committed-artifacts. Absence claims (F-L1..F-L6) were
established by reading the nearest gate/handler and searching for downstream readers,
not by assumption.

## Year-boundary and replay assertions (source-derived, not runtime-proven)

- No caller zeroes condition, hours, odometer, fuel debt, overdue days, asset
  condition/failure flags, compaction legacy, liabilities or `lastConstruct*` stamps
  at day-365 rollover (source-derived; rollover advances clocks/phases only).
- Duplicate construct completion with the same work order id is stamp-guarded
  (`infrastructure-assets.ts` lines ~871-872, ~937, ~973).
- Ledger/NAV post once per effect; invariants re-checked per tick/run.
- These assertions are static: they prove the absence of a reset/double-post writer in
  the traced seams, not that a 730-day run succeeds.

## Unverified items

- Actual 365/730-day runtime termination and numerical NAV trajectories (not probed).
- Any bypass outlet outside the traced seams (unlisted donation/salvage/insurance
  tools were not exhaustively searched beyond the loader paths).
- Whether missing seams (misuse multiplier, overload, fire, spill, contamination,
  loader-specific safety) exist under different names elsewhere in `src/`; the finding
  is that no caller was found from the loader paths, not a whole-repo nonexistence
  proof.
- `realism_v1` zoned-access behavior (not traced beyond the standard ruleset).

## Design docs consulted

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
`lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`,
`lat.md/machinery-labor.md`, `lat.md/land-water.md`, plus root `README.md` and
`CHANGELOG.md`. `plans/`, `deferred/` and prior audits were not used as current truth.
