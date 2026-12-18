# Verification — The chisel plow (12 ft) (`chisel_plow_12ft`)

## What was verified

Every material claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (catalog JSON / checked-in design docs), **runtime-probed** (an executed dispatcher run), or **historical** (an earlier audit or changelog statement). No claim here is runtime-probed.

This is a source-first, no-probe audit: no `bun test`, no full check chain, no live model provider, and no fixed-seed 365-day dispatcher run were executed. The operator's hard constraints (no tests, no delegated subagents, no source/config/`lat.md` edits) were observed. All deliverables were written only to `prompt_results/entity-readiness/equipment/chisel-plow-12ft/`.

Stage gates were applied as specified: **Exposed / Reachable / Executed / Effective / Observable & recoverable / Settled & durable / Repeatable & economical**. "Fully functional" is used only where all applicable gates have live source evidence; economic viability is reported separately from technical support.

## Design corpus inspected (first, source-first)

All non-test Markdown directly under `lat.md/` was treated as the design map, with focused reading of: `machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md`, `catalog.md`, `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `finance.md`, `finance-night.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `scheduler.md`, `season-workflows.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `scoring.md`, `error-model.md`, `engine-support.md`, `simulation.md`, `providers.md`, `public-api.md`, `runner-internals.md`, `persistence.md`, `architecture.md`, `design-decisions.md`. Excluded: `lat.md/tests/**` and `lat.md/.cache/**`. Also read root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Source and artifact inspected (pack-specific)

- `src/farmbench/catalog/data/equipment.json` — `chisel_plow_12ft` row (L304–329), `starting_fleet` row (L1051–1055); committed-artifact.
- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage`.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`.
- `src/farmbench/engine/machinery.ts` — `weatherWearMultiplier`, `terrainFuelUplift`, `applyMachineWear`, `breakdownHazard`, `machineBreakdownProbability`, `machineWorkRateFactor`, `GROUNDED_CONDITION`, `USED_MACHINE_CONDITION`, `MACHINE_SERVICE_DISTANCE_KM`, `MACHINE_SERVICE_INTERVAL_HOURS`, `checkMachineConfigure`, `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`, `repairPartsDelayDays`, `repairDowntimeDays`, `repairQuoteCents`, `machineRepairQuote`, `deliveredFuelPriceCentsPerL`, `dieselQuoteCentsPerL`, `machineFuelBurnL`, `FUEL_TANK_RESERVE_L`, `coldStartFailureRisk`, `COLD_START_UPSET_PCT`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `machineColdExposureLossPct`, `resaleValueAtCondition`, `realisticResaleValueCents`, `withRecomputedResale`, `auctionRealisedGrossCents`, `auctionSettlement`, `AUCTION_*`, `USED_MACHINE_SALE_HAIRCUT_PCT`, `machineAvailableOrdinal`, `machineDelivered`.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` night pass (L640–690), `#applyCalibrationConsequences`, `#regimeFuelUplift`, `#tillageImplementBreakageHazard` roll site, `#applyFuelColdNotice`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#applyMachineOdometer`.
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (till branch L1833–2039), `#tillPassQuality`, `#tillWeedMultiplier`, `#machinePhysicsForOrder`, `#compactionAfterPass`, `CULTIVATOR_DEPTH_SEEDBED_FACTOR`.
- `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids`, `#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason`; `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `#TRAFFICABILITY_MAX_WFPS`.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `scheduler/index.ts` trafficability/gate lines; `scheduler/zone-commit.ts`; `engine/work-windows.ts#workWindowGate`.
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `#duplicateEquipmentAcquisition`, `#configureToolEntries` alias; `machinery-configure.ts`, `machinery-repair.ts#repairToolEntries`, `machinery-auction.ts#auctionToolEntries`, `machinery-logistics.ts#layUpToolEntry`, `#calibrateToolEntry`; `registry-work-orders.ts#createOperationWorkOrder`, `#planTillEffect`; `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`; `tools/registry.ts#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas`.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `#invokeTool`, post-invoke `assertStateInvariants` (L1618–1625); `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts` machinery NAV fold (L780–783); `engine/transaction-friction.ts#appraisalResaleCents`.
- `engine/observe.ts#buildObservation`, `#FieldObservation`; `engine/observe-alerts.ts`; `engine/enabling-tool-integrity.ts`.
- Prior pack at the same path was read as a **historical lead only** and re-derived from current source.

## Probes

None. No fixed-seed dispatcher probe was authorized, so runtime behavior was not re-probed. Every dynamic path (till dispatch, fuel burn, auction settlement, cold exposure, lay-up) is marked source-wired but not runtime-probed. Committed artifacts (catalog rows, design docs, changelog) are dated evidence, not proof that today's source behaves identically; current source was re-read for every finding.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, versioned guards, arithmetic |
| committed-artifact | `equipment.json` catalog rows, `lat.md/` design docs, `CHANGELOG.md` |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs (CH-USED-NAV, CH-COLD-CAP, CH-DUP-BUY, COMMON-06, COMMON-08, F-EQ-02, CAP-OBS) and the reference-year profitability note |

## Result summary

- Overall verdict: **Partially functional**; technical support largely source-wired, economic viability not verifiable.
- Findings: Critical 0, High 0, Medium 2 (CH-NOTILL-TIMING, CH-USED-NAV), Low 2 (CH-LAYUP-AUTO-CASH, CH-TRAFFIC-DOC).
- Prior findings resolved in current source and not re-reported: CH-DUP-BUY, CH-COLD-CAP, plus the prompt-listed COMMON-06, COMMON-08, F-EQ-02, CAP-OBS, invariant-at-post-invoke and depth/failed-stand seam.

Back to the [pack index](README.md).
