# Verification — `sprayer_pull_60ft`

## Evidence classes

Every material claim in this pack carries one evidence class:

| Class | Used for |
|---|---|
| **source-verified** | Current `src/` reads: registry entries, handlers, engine mutations, constants, call graph, post-invoke guards |
| **committed-artifact** | `catalog/data/equipment.json` rows and checked-in constant tables |
| **runtime-probed** | Nothing in this pack |
| **historical** | Earlier audit IDs and prompt post-remediation notes, cited only as leads |

Source-derived arithmetic can prove a basis mismatch or an inert helper; it cannot prove that a seeded dispatcher path succeeds. No runtime claim is made anywhere in this pack.

## Persona and frame (declared, not executed)

Seed `sprayer-pull-60ft-audit`; `standard` ruleset; canonical `standard` opening scenario (which carries the condition-60 fleet sprayer with the 800,000¢ catalog anchor); 365-day horizon, four phases per day. These are the audit's declared reading frame, not a run that was executed.

## Shared corpus inspected

Non-test Markdown directly under `lat.md/` (excluded `lat.md/tests/**` and `lat.md/.cache/**`): `machinery-labor`, `catalog-loaders`, `catalog-domains`, `crop-operations`, `precision-agronomy`, `crops`, `weather`, `land-water`, `finance`, `state-model`, `invariants`, `scheduler`, `season-workflows`, `tool-catalog`, `tool-plumbing`, `tools`, plus the module map, architecture, design-decisions, simulation, scoring, compliance-trade, community-welfare, environmental-systems, enterprise-economics, events-markets, finance-night, public-api and validity pages read for cross-checks. Root `README.md` and `CHANGELOG.md` were read. `plans/` and `deferred/` were not used to establish status.

## Pack-specific source inspected

- `src/farmbench/catalog/data/equipment.json` — `sprayer_pull_60ft` row (id, name, T1, 75 hp, 18.3 m, 7 ac/h, 2.2M/1.155M/49.5k, 7-day lead, `spray`) and its `starting_fleet` row (condition 60, 800,000¢ anchor).
- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#validateMachine` — unique-id, starting-fleet reference and operation coverage checks.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`.
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine`, `sell_machine`, `lease_machine`, `get_machine_status`), `tools/registry/machinery-configure.ts#configureMachineToolEntry` (`configure_machine`), `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#lay_up_machine`, `tools/registry/machinery-repair.ts#repairToolEntries`, `tools/registry/machinery-auction.ts#auctionToolEntries`.
- `src/farmbench/engine/machinery.ts` — `applyMachineWear`, `weatherWearMultiplier`, `terrainFuelUplift`, `COLD_WEAR_MULTIPLIER`, `breakdownHazard`, `machineBreakdownProbability`, `machineWorkRateFactor`, `GROUNDED_CONDITION`, `machineGrounded`, `machineHoursUntilService`, `machineMaintenanceCostCents`, `checkMachineConfigure`, `ATTACH_SWITCH_HOURS`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairQuoteCents`, `machineRepairQuote`, `machineFuelBurnL`, `dieselQuoteCentsPerL`, `coldStartFailureRisk`, `sprayerWaterFreezeRisk`, `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `resaleValueAtCondition`, `realisticResaleValueCents`, `withRecomputedResale`, `auctionRealisedGrossCents`, `auctionSettlement` and the auction constants.
- `src/farmbench/engine/machinery-system.ts` — `createMachinerySystem`, `applyCalibrationConsequences`, `workOrderFuelBurnL`, `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure`, `runScheduledMaintenance`, `applyDeliveryNotices`, wiring at lines 665–687.
- `src/farmbench/engine/calibration.ts` — `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `sprayerOverapplyPct`, `overlapWastePct`, `gpsOverlapReductionPct`, `partsLeadDays`, `winterisationDue`.
- `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `#carryoverPlantBackDays`, label gate helpers; `src/farmbench/tools/work-order-label-checks.ts`, `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/registry/field-work.ts#spray_field`.
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, `#applySprayWorkOrder`, `#applyFieldOperationCompletion`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/agronomy.ts` (live efficacy consumer at line 1645); `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp`.
- `src/farmbench/engine/observe.ts#buildObservation` (spray stop, forecast band, drift decision, label-gate inputs), `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts` (machinery/receivables NAV buckets), `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/tool-codes.ts`.

## Probes

None. No fixed-seed dispatcher probe was run (not authorized), and no test or check command was executed. Every dynamic path is reported as **not re-probed**; the prompt's optional fixed-seed probe was skipped per the operator constraint, so runtime behavior was not re-probed.

## Limits

- Registration, wiring, arithmetic and once-keys are proven from source; a successful seeded tool path is not.
- Economic statements are arithmetic on published catalog/engine constants (used-unit sale basis, opening-fleet haircut), not a profitable seed or a 365-day reconciliation.
- "Fully functional" stage verdicts mean all source-visible gates have live callers; they do not substitute for a runtime run.
- Prior reports in the target folder were treated as historical leads only; current status was re-derived from current source.

Back to the [pack index](README.md).
