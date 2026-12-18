# Verification — The second grain truck (`grain_truck_second`)

## What was verified

Every material claim is labelled: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog row), **runtime-probed** (an executed run) or **historical** (an earlier audit/changelog statement). Source-derived arithmetic can prove an impossibility or a valuation gap; it cannot prove a dispatcher path succeeds.

This is a **source-only audit**. No `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe were run (operator forbids tests and runtime probes to save compute). Therefore no dynamic path is claimed as runtime-probed, and technical support is reported separately from economic viability.

## Seed, ruleset, opening scenario, horizon

- Seed: committed benchmark seed set; **not re-probed** in this audit.
- Ruleset: default; odometer and lay-up passes are unconditional (`src/farmbench/engine/machinery-system.ts`, 669–683).
- Opening scenario: benchmark default — 10,000,000¢ cash (`src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`, line 82); `grain_truck_25t` in `starting_fleet`, `grain_truck_second` absent (`equipment.json`, 1001–1062).
- Horizon: 365 days × 4 phases; a 7-day new-truck lead clears the horizon (`buy_machine` `LEAD_TIME_EXCEEDS_HORIZON` guard, machinery.ts tools 972–985).

## Source and corpus inspected

Design docs (direct non-test Markdown under `lat.md/`, plus root `README.md` and `CHANGELOG.md`): `machinery-labor.md`, `catalog-domains.md`, `catalog.md`, `catalog-loaders.md`, `crop-operations.md`, `marketing-channels.md`, `compliance-trade.md`, `weather.md`, `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, `scheduler.md`, `runner-internals.md`, `providers.md`, `public-api.md`. Intent for the truck was grounded in `machinery-labor.md` (80,000 lb GVW, spring-frost axle limits, 150-mile CDL exemption, truck double-booking), `scheduler.md` (truck slots from the serviceable `grain_truck*` fleet), `marketing-channels.md#Elevator and freight`, `crop-operations.md#Hauling and storage`, `scoring.md` and `toolid`/tool plumbing docs. The docs do not name `grain_truck_second` directly; it is a generic `kind: 'truck'` handled by the shared machinery/gates.

Pack-specific source (all read directly):
- `src/farmbench/catalog/data/equipment.json` (`grain_truck_second` 277–302; `grain_truck_25t` 250–275; `starting_fleet` 1001–1062).
- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#MachineSchema`, `#StartingMachineSchema`; `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog`.
- `src/farmbench/engine/machinery.ts` (wear, weather multipliers, grounding, breakdown, service, configure, repair quoting, refuel/fuel pricing, cold start/exposure, auction/valuation, odometer).
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineLayUp`, `#runScheduledMaintenance`, `#roadHaulBurnL`, `#chargedRoadKm`, `#MACHINE_LAY_UP_COST_CENTS`.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`.
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `#isTruckMachine`, `#truckDoubleBookingRefusal`; `scheduler/index.ts#haulComplianceVerdict`; `scheduler/machine-capability.ts#machineCapabilityVerdict`.
- `src/farmbench/engine/crop-haul.ts#haulLoadGate`, `#applyHaulWorkOrder`; `crop-completion.ts#applyWorkOrderCompletion`.
- `src/farmbench/engine/elevator.ts`, `storage-logistics.ts#storageCapacityAvailable`, `drying.ts`, `calibrated-livestock.ts#axleLimitLb/#dryingFuelGalPerBuPerPoint`, `crop-quality.ts#publishedTestWeightBandForCrop`, `transaction-friction.ts#appraisalResaleCents`.
- Tool registry: `tools/registry/machinery.ts#machineryToolEntries` (status/buy/sell/lease/maintenance, `duplicateEquipmentAcquisition`, `deliveredCalibrationDays`), `machinery-logistics.ts#calibrateToolEntry/#refuelToolEntry/#lay_up_machine`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-configure.ts`, `machinery/hire-contractor.ts`, `logistics.ts#logisticsToolEntries` (haul_load, schedule_delivery, settle_elevator, get_elevator_matrix), `tool-codes.ts#TOOL_RESULT_CODES`, `input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Plumbing/runtime: `tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`, `runner/dispatcher.ts#invokeToolCore`, `runner/tool-validation.ts#validateToolArgs`, `engine/tick.ts#runTick`, `engine/observe.ts#buildObservation`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`.

## Probes

None. No dispatcher probe was authorized, so every dynamic path is marked **not re-probed**. The prior report's committed artifacts are treated as **historical** leads only; current status was re-derived from current source.

## Resolved since prior audit

Verified in current source; not re-reported as open:
- **COMMON-06** — `recommendationId` admitted for `buy_machine`: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (1367–1371) and handler read (`tools/registry/machinery.ts`, 999–1045).
- **COMMON-08** — lay-up no longer a silent Night no-op: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (1520–1744) returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and posts one 8,500¢ ledger line; Night `applyMachineLayUp` (`machinery-system.ts`, 2442–2565) posts per unit.
- **Invariants at post-invoke** — `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts` (1618–1625).
- **F-EQ-02** — odometer live in every ruleset: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally each phase (669–671).
- **truck-tank** — catalog stamp fills the tank (`tools/registry/machinery.ts#catalogFuelStamp`, 1227); **config-obs** — status publishes `configure`/`installedOptions` (795–796); **odom-drift** — nightly odometer accumulation (`machinery.ts#accumulateMachineOdometerKm`, 2177–2190).
- **TR2-SHARED-BOTTLENECK (prior)** — recast: current source uses per-buyer receiving bands (`tools/registry/logistics.ts#BUYER_RECEIVING_CAPACITY_BU`, 120–126; `#remainingReceivingBu`, 151–166) and displays each buyer's remaining capacity, so a second truck can reach a different receiver with free capacity. The remaining same-destination cap is real but is a disclosed economic constraint (enforced at `schedule_delivery`, 1346–1379), not a wiring defect.

## Limits

- Source inspection proves registration, wiring, constants and arithmetic; it cannot prove a seeded dispatcher path succeeds or that a 365-day with/without comparison is profitable.
- Economic conclusions are arithmetic on published catalog/engine constants and are reported as **technical support** (strong) vs **economic viability** (not established).
- No source, test, catalog, config or `lat.md/` file was modified during this audit.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, rollback wiring |
| committed-artifact | `equipment.json` rows and `starting_fleet` |
| runtime-probed | nothing in this pack |
| historical | prior-audit IDs and changelog statements, cited only as leads |

Back to the [pack index](README.md).
