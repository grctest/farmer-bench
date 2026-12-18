# Verification — `baler_hay_equipment`

## Evidence classes used

| Class | Used for |
|---|---|
| **source-verified** | Current `src/` registry entries, handlers, engine helpers/constants, gates, scheduler/Night call sites, ledger/scoring wiring, absence of symbols. |
| **committed-artifact** | Catalog rows in `src/farmbench/catalog/data/equipment.json` and `grain-handling.json` (shipped data), read as committed data. |
| **runtime-probed** | Nothing in this pack. |
| **historical** | Prior audit finding IDs cited by the prompt's post-remediation notes; not used to establish current status. |

## What was verified

- Read the full prompt, then all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `.cache/**`) plus root `README.md` and `CHANGELOG.md`. Primary intent sources: `machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md`, `crops.md`, `crop-operations.md`, `livestock.md` (forage/feed context), `land-water.md`, `weather.md`, `finance.md`, `state-model.md`, `invariants.md`, `scheduler.md`, `season-workflows.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`.
- Re-derived reality from current code starting at `TOOL_REGISTRY` and following `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState`, `validateToolArgs` / `normalizeToolArgKeys`, `invokeTool`, then handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Searched for callers of every named helper. A helper, constant, state field or notice without a live caller is reported as such (e.g. the dead `L-<order.id>` calibration lookup; the absent bale-density field).

## Pack-specific source inspected

Catalog/identity: `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`; `src/farmbench/catalog/data/equipment.json` (`baler_hay_equipment` row), `grain-handling.json` (alfalfa severe moisture 22%, safe storage 15–18%, harvest 20–30%).

Acquisition/configure/repair/auction tools: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine`, `lease_machine`, `sell_machine`, `schedule_maintenance`, `get_contractor_market`), `#machinery-repair.ts#repairToolEntries`, `#machinery-configure.ts#configureMachineToolEntry`, `#machinery-logistics.ts` (`lay_up_machine`, `refuel`, `calibrate`), `#machinery-auction.ts#auctionToolEntries`, `#machinery/hire-contractor.ts#hireContractorToolEntry`.

Engine: `src/farmbench/engine/equipment-acquisition.ts` (`buyMachine`, `leaseMachineCostCents`), `machinery.ts` (wear, `weatherWearMultiplier`, `machineWorkRateFactor`, `machineGrounded`/`GROUNDED_CONDITION`, `checkMachineConfigure`, `machineHoursUntilService`, `breakdownHazard`, repair helpers, `machineFuelBurnL`, `dieselQuoteCentsPerL`, cold-start/exposure, `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement` constants), `transaction-friction.ts#appraisalResaleCents`, `machinery-system.ts#createMachinerySystem` (`applyCalibrationConsequences`, `applyMachineLayUp`, `applyMachineColdExposure`, `runScheduledMaintenance`, `applyMachineOdometer`, delivery notices), `calibration.ts#CALIBRATION_KINDS`/`#CALIBRATION_INTERVAL_DAYS`/`#balerCalibrationLossPct`, `fuel-pricing.ts` (bulk tiers, delivery fee), `contractor-capacity.ts` (`baling` service), `forage.ts#applyForageWorkOrderCompletion`/`#baleForage`/`#projectForageWindrows`/Night combustion, `crop-operations.ts#applyFieldOperationCompletion`, `storage-logistics.ts#storageCapacityAvailable`, `scheduler/index.ts#postWorkOrderCosts`/`#reverseWorkOrderCosts`/`#requeueBlockedWorkOrder`, `scheduler/work-orders.ts#activateWorkOrder`/`#createWorkOrder`, `scheduler/machine-capability.ts#machineCapabilityVerdict`, `observe.ts#buildObservation`, `observe-views.ts#combustionRiskReadouts`, `observe-alerts.ts` (cold-start/notice enabling tools), `ledger.ts#postLedgerEntry`, `scoring.ts#collectRawSums`/`#FORCED_LIQUIDATION_HAIRCUTS`, `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`.

Runner/plumbing: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`#providerVisibleTools`/`#exportToolSchemas`/`#availableToolsForState`, `#registry-types.ts` alias table, `#input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, `#runner/tool-validation.ts#validateToolArgs`/`#normalizeToolArgKeys`, `#runner/dispatcher.ts#invokeTool`/`#invokeToolCore`.

## Probes

None. The fixed-seed public-dispatcher probe was explicitly skipped per the operator instruction; no `bun test`, check chain, CI run or live model provider was used. All dynamic claims are therefore marked **not re-probed**, and no report claims a seeded dispatcher path succeeds. Source-derived arithmetic establishes the acquisition NAV defects (additive source-verified evidence) but not runtime success.

## Limits

- Registration, wiring and arithmetic are proven from source; a seeded 365-day path is not.
- Economic conclusions are arithmetic on published catalog/engine constants, not a profitable seed. One seed or a reference hay margin does not establish baler profitability, and none was executed.
- State hashes and "no double-post" claims are derived from once-key/balance code, not from a replayed run.

Back to the [pack index](README.md).
