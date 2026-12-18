# Verification — `row_crop_tractor_300`

## What was verified

Every material claim in this pack is labelled with one evidence class:

| Class | Used for |
|---|---|
| **source-verified** | Registry entries, handlers, engine mutations, constants, gates and arithmetic read from current `src/`. |
| **committed-artifact** | The `equipment.json` catalog row and `starting_fleet`, and checked-in design docs under `lat.md/`. |
| **runtime-probed** | Nothing in this pack. |
| **historical** | Earlier audit IDs and prompt-note caveats, used only as leads. |

This is a source-only audit: no `bun test`, no full check chain, and no live model provider were run. **No fixed-seed dispatcher probe was authorized or performed**, so runtime behavior was not re-probed and no path is claimed to succeed at runtime. A source-only audit may establish a defect or an arithmetic impossibility; it cannot prove that a seeded dispatcher path succeeds.

## Sources inspected

Design docs (intent): non-test Markdown under `lat.md/` — notably `machinery-labor.md`, `catalog-domains.md`, `catalog.md`, `catalog-loaders.md`, `simulation.md`, `scheduler.md`, `weather.md`, `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `crop-operations.md` — plus root `README.md` and `CHANGELOG.md`.

Source (reality) inspected for this entity:

- `src/farmbench/catalog/data/equipment.json` — `row_crop_tractor_300` row (T3, 300 hp, 30 kph, 26 L/h, 500 L, 16M/8.4M/360k, lead 21) and absence from `starting_fleet`.
- `src/farmbench/catalog/equipment.ts` — `parseEquipmentCatalog`, `validateMachine`, `EQUIPMENT_OPERATIONS` (`transport_machine` at line 27).
- `src/farmbench/engine/equipment-acquisition.ts` — `buyMachine`, `sellMachine`, `leaseMachineCostCents`, `machineTierAllowedFor`.
- `src/farmbench/engine/machinery.ts` — `applyMachineWear`, `weatherWearMultiplier`, `terrainFuelUplift`, `breakdownHazard`, `machineBreakdownProbability`, `machineGrounded`, `GROUNDED_CONDITION`, `machineFuelBurnL`, `machineHoursUntilService`, `machineMaintenanceCostCents`, `checkMachineConfigure`, `travelSpeedKphFor`, `COLD_START_UPSET_PCT`/`coldStartFailureRisk`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`/`machineColdExposureLossPct`, repair/auction/resale helpers (`repairDowntimeDays`, `repairQuoteCents`, `repairNetNavCents`, `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`), fuel helpers (`dieselQuoteCentsPerL`, `refuelTank`, `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `YARD_TANK_CAPACITY_L`).
- `src/farmbench/engine/machinery-system.ts` — `createMachinerySystem` Night pass, `applyMachineOdometer`, `applyMachineLayUp` (`MACHINE_LAY_UP_COST_CENTS`), `applyMachineColdExposure` (cap enforcement), `runScheduledMaintenance`, `applyDeliveryNotices`, cold-wear `COLD_WEAR_MULTIPLIER` application.
- `src/farmbench/engine/calibration.ts` — `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `planterSeedErrorPct`, `overlapWastePct`, `unevenEmergencePenaltyPct`, `tyreFuelUpliftPct`, `calibrationFuelUpliftPct`; `machinery-system.ts#applyCalibrationConsequences` and `crop-completion.ts#applyCropWorkOrderCompletion` for persisted consequences.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` and `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` for power/mount/crop-scope gates.
- Tool registries: `registry/machinery.ts` (`buy_machine`, `sell_machine`, `lease_machine`, `get_machinery_status`, `schedule_maintenance`), `registry/machinery-logistics.ts` (`refuel`, `calibrate_equipment`, `lay_up_machine`), `registry/machinery-repair.ts` (`repair_machine`), `registry/machinery-auction.ts` (list/settle/relist), `registry/machinery/hire-contractor.ts` (`hire_contractor`), `registry/shop.ts` (`manage_shop`).
- Plumbing: `tools/registry.ts` (`TOOL_REGISTRY`, duplicate-name assertion, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`), `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`recommendationId`), `runner/dispatcher.ts` (`invokeToolCore`, post-invoke `assertStateInvariants`), `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`/`computeDetailedNav`, `engine/state/invariants.ts#assertStateInvariants`, `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts` machinery alerts/enabling-tool map.

## Probes

None. No dispatcher probe was authorized, so every dynamic path is marked **not re-probed**. No fixed-seed 365-day run was executed; repeatability, terminal-state and a profitable seed are therefore **not verifiable** in this pack.

## Limits

- Source inspection proves registration, wiring, arithmetic and single-writer/once-key guards; it cannot prove that a seeded dispatcher path succeeds or that no runtime-only ordering defect exists.
- Economic conclusions (notably RT3-USED-NAV) are deterministic arithmetic over catalog/engine constants, not results of a profitable seed. Reference profitability artifacts are dated committed evidence, not proof that today's source still behaves identically, and were not re-probed.
- The prompt's "post-remediation" note is treated as historical; where current source disagrees (notably the cold-exposure cap), current source is authoritative and the change is recorded under `findings-and-fixes.md#Resolved-since-prior-audit`.

Back to the [pack index](README.md).
