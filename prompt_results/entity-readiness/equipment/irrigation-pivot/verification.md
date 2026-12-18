# Verification — the irrigation pivot (`irrigation_pivot`)

## Evidence classes used

- **source-verified** — derived by direct reads of the current source/docs in this audit. This is the class for every finding and every stage trace below.
- **committed-artifact** — a dated checked-in file/provenance record; treated as historical lead only, not proof of today's behavior.
- **historical** — a prior report finding or prompt note, used as a lead and re-derived from current source before being adopted.
- **runtime-probed** — **none**. No dispatcher was run with a fixed seed, no test command was executed, and no live model provider was called. Runtime behavior was not re-probed.

## Probe status

The optional fixed-seed public-dispatcher probe was **skipped** per the operator constraint. No `bun test`, `npm test`, full check chain, CI check or live model call was run. All conclusions about dispatcher success are therefore explicitly withheld: a source-wired handler is not claimed to have been executed successfully. Arithmetic impossibilities and dead seams are provable from source; runtime success is not.

## Persona recorded (not executed)

Seed `1`, ruleset `standard`, opening `src/farmbench/engine/scenario.ts#buildStartingState` (40-acre `home_place_40` starting lease, 10,000,000¢ opening cash, no opening worker, no pivot in opening fleet), horizon 365 days / 1,460 ticks. No seed-1 or reference profitability is assumed.

## Design documents read (non-test Markdown directly under `lat.md/`)

`README.md`, `CHANGELOG.md`, and the focused pages: `machinery-labor.md`, `land-water.md`, `weather.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tools.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`. `plans/` and `deferred/` were not used to establish status. Only sections bearing on the pivot were used from the broader pages.

## Source files directly inspected (current)

Catalog and acquisition:
- `src/farmbench/catalog/equipment.ts` (`EQUIPMENT_OPERATIONS`, `MachineSchema`, `parseEquipmentCatalog`, `validateMachine`)
- `src/farmbench/catalog/data/equipment.json` (`irrigation_pivot` row)
- `src/farmbench/catalog/data/parcels.json`, `src/farmbench/catalog/data/finance/finance.json`
- `src/farmbench/engine/equipment-acquisition.ts` (`machineTierAllowedFor`, `buyMachine`, `sellMachine`, `leaseMachineCostCents`)
- `src/farmbench/engine/scenario.ts` (`buildStartingState`, `STARTING_CASH_CENTS`, opening fleet/structures)

Machinery core and system:
- `src/farmbench/engine/machinery.ts` (`applyMachineWear`, `weatherWearMultiplier`, `breakdownHazard`, `machineBreakdownProbability`, `machineGrounded`/`GROUNDED_CONDITION`, `machineFuelBurnL`, `machineHoursUntilService`, `machineMaintenanceCostCents`, `checkMachineConfigure`, `coldStartFailureRisk`/`COLD_START_UPSET_PCT`, `machineColdExposureLossPct`, `repairDowntimeDays`, `repairQuoteCents`, `repairNetNavCents`, `machineRepairQuote`, `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`, `dieselQuoteCentsPerL`, `deliveredFuelPriceCentsPerL`, `refuelTank`, `FUEL_TANK_RESERVE_L`, `YARD_TANK_CAPACITY_L`, `equipmentLeadTimeDays`, `machineDelivered`, `machineAgeYearsAt`, `auction* constants`)
- `src/farmbench/engine/machinery-system.ts` (`createMachinerySystem` Night pass, wear factor 4/0.5, work-order pause, `applyMachineLayUp`, `applyMachineColdExposure`, `runScheduledMaintenance`, `applyMachineOdometer`, calibration consequences)
- `src/farmbench/engine/calibration.ts` (`CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `calibrationOverdue`, advisory-only `partsLeadDays`/`winterisationDue`)
- `src/farmbench/engine/quote.ts` (`dealerFinancingTerms` underwriting authority)

Water, weather and crop path:
- `src/farmbench/engine/water-rights.ts` (`checkIrrigationFeasibility`, `ensureFieldWater`, `parcelSupportsIrrigation`, `winterisationStatus`, `burstPipeOutcome`, `applyBurstFromField`, `applyIrrigateCompletion`, `applyWinteriseCompletion`, `resolveIrrigationCallerInputs`, `pivotUniformityFactor`)
- `src/farmbench/engine/agronomy.ts` / `agronomy-field-weather.ts` (nightly burst stamp, `etWaterQualityFactor`, `etDeficitYieldFactor` consumption of `irrigationEvents`)
- `src/farmbench/engine/water-operations.ts` (`servicePivot`, `PIVOT_SERVICE_*`)
- `src/farmbench/engine/yield.ts` (`waterStressFactor`, `etDeficitYieldFactor`)

Tools and plumbing:
- `src/farmbench/tools/registry/machinery.ts` (`machineryToolEntries`: `get_machinery_status`, `buy_machine`, `sell_machine`, `lease_machine`, `CONTRACTOR_SERVICES`, `dealerFinancingTerms`)
- `src/farmbench/tools/registry/machinery-repair.ts` (`repairToolEntries`), `machinery-auction.ts` (`auctionToolEntries`), `machinery-configure.ts` (`configure_machine`), `machinery-logistics.ts` (`refuelToolEntry`, `calibrateToolEntry`, `lay_up_machine`)
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES`
- `src/farmbench/tools/registry/field-work.ts` (`irrigate_field`, `winterise_irrigation`, `inspect_pivot`), `registry-work-orders.ts` (`createIrrigateWorkOrder`, `createWinteriseIrrigationWorkOrder`, `assertIrrigationOrderGates` is in `field-work-irrigation-gates.ts`), `registry/infrastructure.ts` (`repair_burst_pipe`), `registry/water.ts` (`get_water_status`), `registry/workforce.ts` (`manage_workforce certify`)
- `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `availableToolsForState`, alias/normalization), `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `runner/dispatcher.ts#invokeTool` (invariant call), `runner/tool-validation.ts` (boundary policy), `tools/tool-codes.ts` (code taxonomy)

Settlement, observation, invariants, scoring:
- `src/farmbench/engine/observe.ts#buildObservation`, `observe-alerts.ts` (winterisation/burst alerts, enabling-tool normalization), `observe-views.ts`
- `src/farmbench/engine/tick.ts#runTick`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`

Symbol-level searches performed: repository-wide `applicationRateMmPerHour`, `installedFieldId`, `irrigate_run`, `winterise_irrigation`, `USED_UNAVAILABLE`, `LEASE_UNAVAILABLE`, `MACHINE_LAY_UP_COST_CENTS`, `repair_burst_pipe`, `machineDelivered`, `contractor` service enums. These established the single-registration counts (every pivot-related tool name appears exactly once as `name: '<tool>'`) and the dead/partial seams reported in `findings-and-fixes.md`.

## Duplicate/schema checks

- One registry entry per relevant tool name (`irrigate_field`, `winterise_irrigation`, `lay_up_machine`, `refuel`, `get_machinery_status`, `buy_machine`, `lease_machine`, `sell_machine`, `repair_machine`, `calibrate_equipment`, `configure_machine`, `inspect_pivot`, `repair_burst_pipe`, `schedule_maintenance`, `list/settle/relist_machine_auction`, `hire_contractor`): each occurs once. `TOOL_BY_NAME` throws on duplicates at construction (`lat.md/tools.md`).
- `EQUIPMENT_OPERATIONS` lists `irrigate_run` and `winterise_irrigation` once each; the catalog row's capabilities match.
- Provider schema admits the handler arguments through `fallbackArgKeysFor`; `recommendationId` is admitted (prior COMMON-06 resolved); caller price/grade labels are echoed as `ignoredArgs` in refuel/sell/auction paths.

## Guard rails observed

Fields, soils, weather, crops and contractors were read only where a pivot action depends on them (field capacity/wilting point/saturation, ET/water-stress yield, freeze/burst, contractor fallback). No operator, household or whole-farm-management simulation was audited. The missing used and lease paths were verified as deliberate constraints (`USED_UNAVAILABLE`, `LEASE_UNAVAILABLE`), not papered over. Advisory-only or unwired helpers were reported as such rather than treated as implemented loops: notably `applicationRateMmPerHour` (PV-01), `calibration.ts#partsLeadDays`/`#winterisationDue` (advisory, no settlement consumer), and the absence of an irrigation contractor service (PV-02).

## Limits

- No runtime path is claimed successful; technical support and economic viability are reported separately in the README.
- No fixed-seed 365-day year was reconciled; no second-season persistence run was executed; no guard path was probed.
- The "Resolved since prior audit" items are source-verified current facts, not re-probed runtime results.

Back to the [pack index](README.md).
