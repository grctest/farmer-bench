# Verification — Row-crop tractor (150 hp) (`row_crop_tractor_150`)

## Scope and labels

Direct reads of all non-test `lat.md/*.md`, root `README.md`/`CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or model provider. Labels: source-verified, committed-artifact (dated repo/design artifact), historical (prior packs), runtime-probed (none). No runtime success claimed.

## Symbol verification

**Present (source-verified):** parseEquipmentCatalog, EQUIPMENT_OPERATIONS, validateMachine, checkMachineConfigure, travelSpeedKphFor, applyMachineWear, weatherWearMultiplier, breakdownHazard, machineGrounded, GROUNDED_CONDITION, machineFuelBurnL, machineHoursUntilService, machineServiceOverdue, machineMaintenanceCostCents, repairDowntimeDays, repairQuoteCents, repairNetNavCents, resaleValueAtCondition, realisticResaleValueCents, auctionRealisedGrossCents, auctionSettlement, coldStartFailureRisk, machineColdExposureLossPct, CALIBRATION_KINDS, CALIBRATION_INTERVAL_DAYS, createMachinerySystem, applyMachineLayUp, runScheduledMaintenance, MACHINE_LAY_UP_COST_CENTS, dieselQuoteCentsPerL, buildObservation, runTick, postLedgerEntry, scoreFarmRun, assertStateInvariants, buyMachine, sellMachine, leaseMachineCostCents.

**Absent or drifted (stale citations and design-map drift; see findings):** `fuel-pricing.ts#dieselQuoteCentsPerL` (lives at `machinery.ts#dieselQuoteCentsPerL:1152`) — F-EQ-01, the design-doc claim that `applyMachineOdometer` is realism_v1-only is stale — F-EQ-02, catalog `working_speed_kph` consumed by work-order planning (only switch-trip math consumes it) — F-EQ-03.

## Cross-checks

- `TOOL_REGISTRY` uniqueness holds; each machine tool has one entry; provider-visible schemas expose the handler aliases.

- `machineCapabilityVerdict` is the single binding gate for activation and auto-dispatch and reads catalog/state, not caller labels.

- Night machinery system runs `applyCalibrationConsequences`, `applyCombineLoss` (combines), wear, breakdown, repair completion, service, lay-up and cold exposure.

- All rejection codes emitted by these handlers are registered in `tools/tool-codes.ts`; enabling-tool references validate against provider-visible tools.

- Auction and sale price from `auctionRealisedGrossCents`/`realisticResaleValueCents`; no caller price field reaches the ledger.

- Machine NAV uses the persisted resale basis in `scoreFarmRun`; `assertStateInvariants` bounds condition/tank/totals across ticks.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no runtime probe of breakdown/calibration/auction paths and no entity-specific profit figure. `lat check` was not run: the `lat` CLI is not on PATH in this environment; no `lat.md/` file was modified by this audit. Economics are source-derived arithmetic only.
