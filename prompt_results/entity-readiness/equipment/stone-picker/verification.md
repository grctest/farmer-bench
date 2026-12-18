# Verification — The stone picker (`stone_picker`)

## What was verified

Every material claim in this pack is labelled **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog JSON or design doc), **runtime-probed** (executed run), or **historical** (earlier audit/prompt note). This pack is a source-only audit: no `bun test`, no check chain, no live model/LLM provider, and no fixed-seed public-dispatcher probe. Per operator instruction, runtime behaviour was **not re-probed**; no stage claims dispatcher success.

## Audit frame (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `stone-audit-20261218` (analytical frame only; no run performed) |
| Ruleset | `standard` |
| Opening scenario | Default opening fleet including `utility_tractor_75` (75 hp, T1, 70 L tank, 7 L/h, condition 65, 3,200 h); a stony potato field is the target; `stone_picker` is absent from `starting_fleet` |
| Horizon | 365 crop-year days, 4 phases/day, 1,460 ticks |
| Persona | Agent owning/hiring the picker for profit; no unrelated enterprise simulated |

## Design corpus inspected (intent)

Non-test Markdown directly under `lat.md/` was surveyed (excluding `lat.md/tests/**` and `lat.md/.cache/**`), with focused reading of `machinery-labor.md` (wear, repair, acquisition/auctions, machine-capability binding at lines 148–150), `scheduler.md` (work orders, Night dispatch, `ZONE_COMMITTABLE_OPS` including `stone_pick` at line 41, implement-governed capacity at line 55), `enterprise-economics.md` (stone-load 0–3, bruise dockage 0.04/load, damage 0.1/load capped 0.3, sensitivity 1.5× root crops, stone class ceiling at line 55), `crop-operations.md` and `crops.md` (harvest bruise/quality settlement), `weather.md`, `land-water.md`, `finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `scoring.md`, `state-seams.md`, `invariants.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.

## Source inspected (reality)

- Catalog: `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertOperationCoverage`; `catalog/data/equipment.json` (`stone_picker` lines 609–634, `starting_fleet` lines 1001+).
- Registry/plumbing: `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts` (normalize line 1361, validate line 1362, `assertStateInvariants` line 1620); `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`.
- Tools: `tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status`, `buy_machine`, `sell_machine`, `lease_machine`, `schedule_maintenance`), `machinery-configure.ts#configureMachineToolEntry`, `machinery-repair.ts#repairToolEntries`, `machinery-auction.ts#auctionToolEntries`, `machinery-logistics.ts#lay_up_machine`/`unlay_machine`/`refuel`/`calibrate_equipment`, `registry-work-orders.ts#createOperationWorkOrder` (capacity plan lines 615–707, `BELOW_STONE_CEILING` lines 951–963), `registry-work-order-activation.ts` (fuel preflight lines 961–996, `resolveMachineBinding` lines 1297–1378).
- Engine: `engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `engine/machinery.ts` — `weatherWearMultiplier`, `terrainFuelUplift`, `applyMachineWear`, `breakdownHazard`, `machineBreakdownProbability`, `machineWorkRateFactor`, `machineGrounded`, `machineLaidUpForYear`, `machineServiceOverdue`, `checkMachineConfigure`, `repairDowntimeDays`, `repairQuoteCents`, `machineRepairQuote`, `deliveredFuelPriceCentsPerL`, `fuelBurnAgainstReserve`, `machineFuelBurnL`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`; `engine/transaction-friction.ts#appraisalResaleCents`; `engine/fuel-pricing.ts` (120¢/L, 15¢ delivery, 2%/5% tiers); `engine/machinery-system.ts#createMachinerySystem`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#applyCalibrationConsequences`, `#applyMachineOdometer`, `#repossessExpiredLeases`; `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `engine/crop-operations.ts#applyFieldOperationCompletion` (stone branch lines 2041–2102); `engine/scheduler/zone-commit.ts#applyZoneCompletion` (stone case lines 186–196); `engine/scheduler/index.ts` (`SPECIALTY_FOR_OPERATION`, `conditionScalingAttachment`, `applyFieldOperationCompletion` call), `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/soil-grading.ts#stoneCeilingByCrop`, `#stoneBruiseRiskPct`, `#stoneDamageProbability`; `engine/crop-quality.ts#potatoBlightQuality`, `#potatoCureOutcome`, `#potatoFieldCureForecast`, `#harvestQualityOverlay`; `engine/observe-views.ts` (stone/ceiling lines 3464–3479, potato forecast lines 3500–3510), `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#rawNavSums` machinery summation (lines 780–783); `engine/state/invariants.ts#assertStateInvariants`.

## Probes

None. No dispatcher/tool probe was authorized and none was run; runtime behaviour is marked "not re-probed" throughout. Source inspection proves registration, wiring, arithmetic and gate presence; it cannot prove a seeded dispatcher path succeeds.

## Limits and evidence mapping

| Class | Used for |
|---|---|
| source-verified | registry entries, schemas, handlers, engine mutations, constants, gates, notices, settlement |
| committed-artifact | `equipment.json` identity/price triplet/lead time; `lat.md/` intent statements |
| runtime-probed | nothing in this pack |
| historical | target-folder prior findings (ST-USED-NAV, ST-COLD-CAP, ST-QUALITY-SEAM) and prompt-note IDs (COMMON-06/08, F-EQ-02, COMMON-03, STONE-01/02) |

Arithmetic shown in findings (used-unit NAV 326,250¢; `machineWorkRateFactor(50) ≈ 0.833`; 3 ac/h × tractor 7 L/h × 135¢/L ≈ 945¢/h) is source-derived and proves value/rate relationships, not that a run succeeds. Any prior report in the target folder was treated as a historical lead only and was overwritten.

Back to the [pack index](README.md).
