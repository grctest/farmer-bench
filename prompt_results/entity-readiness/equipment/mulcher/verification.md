# Verification — The mulcher (`mulcher`)

## What was verified

Every material claim in this pack is labelled **source-verified** (read from the current working tree), **committed-artifact** (a checked-in catalog/row), **runtime-probed** (an executed run), or **historical** (an earlier audit or changelog statement). This is a source-only audit: no `bun test`, no full check chain and no live model provider were run. **No dispatcher probe was executed**, so nothing is labelled runtime-probed and no dynamic path is claimed to succeed.

## Probes

None. The optional fixed-seed dispatcher probe was skipped per operator instruction. All dynamic conclusions rest on static file/symbol evidence and arithmetic over published constants.

## Corpus inspected

- Root `README.md` and `CHANGELOG.md` (no mulcher-specific changelog rows found).
- Non-test Markdown directly under `lat.md/` read/grepped for the mulcher-relevant authorities: `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`, `weather.md`, `finance.md`, `events-markets.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `catalog*.md`, `state-model.md`, `invariants.md`, `error-model.md`, `season-workflows.md`, `enterprise-economics.md`, `environmental-systems.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded from current-status derivation; test names were read only as historical/probe suggestions (e.g. `equipment-mulcher.test.ts`, `final-equip-mulcher-baler.test.ts`, `mulch and roll bonuses`).

## Pack-specific source inspected (exact symbols)

Catalog and registry:
- `catalog/data/equipment.json` (`mulcher` row), `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#assertNoOrphanImplements`, `#assertOperationCoverage`.
- `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, `#fallbackArgKeysFor`.

Acquisition / configuration / dispatch:
- `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `tools/registry/machinery.ts#machineryToolEntries` (buy/lease handlers).
- `engine/machinery.ts#checkMachineConfigure`, `#travelSpeedKphFor`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `engine/scheduler/zone-commit.ts#ZONE_COMMITTABLE_OPS`.
- `runner/dispatcher.ts#invokeToolCore` (normalize/validate/invariants); `engine/tick.ts#runTick`; `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#scoreFarmRun`; `engine/ledger.ts#postLedgerEntry`; `engine/observe.ts#buildObservation`, `engine/observe-views.ts`.

Machinery math and systems:
- `engine/machinery.ts`: `#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#COLD_WEAR_MULTIPLIER`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#USED_MACHINE_CONDITION`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`, `#dieselQuoteCentsPerL`, `#fuelBurnAgainstReserve`, `#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#machineAgeYears`.
- `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`; `engine/transaction-friction.ts#appraisalResaleCents`.
- `engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences`, `#applyMachineOdometer`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`.
- `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#mulcherCalibrationLossPct`, `#MULCHER_MAX_RESIDUE_LOSS_PCT`; `tools/registry/machinery-logistics.ts#calibrationKindsForMachine`, `#calibrateToolEntry`, `#lay_up_machine`.
- `tools/registry/machinery-repair.ts#repairToolEntries`; `tools/registry/machinery-auction.ts#auctionToolEntries`.

Cover / crop interaction:
- `engine/intercropping.ts#terminateIntercrop`, `#plantIntercrop`, `#coverTerminationReady`, `#INTERCROP_MIN_TERMINATION_AGE_DAYS`; `engine/crop-operations.ts#applyFieldOperationCompletion`, `#applyCoverTermination`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#mulchBeforeTill`; `tools/registry-work-orders.ts#coverTerminationEligible`, `#createOperationWorkOrder`, `#NOT_A_COVER`.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, dual-authority check, resolved-item re-derivation |
| committed-artifact | `equipment.json` mulcher row and published catalog literals |
| runtime-probed | nothing in this pack |
| historical | prior report IDs and prompt post-remediation notes, treated as leads only |

## Limits

Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds or that a 365-day season is profitable. Economic conclusions are arithmetic on published catalog/engine constants, not a profitable seed. The `terminal` and `forced` NAV bases and second-season persistence were inspected in code, not executed. Findings MULCHER-M-01/M-02/M-03 are re-derived from current source and are not carried over on authority from the prior audit.

## Fix summary (no source changed)

See [findings-and-fixes.md](findings-and-fixes.md): three Medium findings, each with an exact file/symbol fix and paired positive/negative regression scenarios. All previously resolved items remain resolved in current source.

Back to the [pack index](README.md).
