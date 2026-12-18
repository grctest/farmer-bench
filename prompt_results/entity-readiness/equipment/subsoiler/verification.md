# Verification — the subsoiler (`subsoiler`) audit

## Evidence classes used

| Class | Meaning | Used in this audit |
|---|---|---|
| **source-verified** | Claim derived from current source/docs read in this session | Yes — all stage traces and all three findings |
| **committed-artifact** | Dated in-repo artifact (catalog rows, prior report) used as evidence but not re-probed | Catalog `equipment.json` subsoiler row; prior report treated as historical only |
| **historical** | Prior report preserved finding IDs/probes but cannot establish current status | Prior `findings-and-fixes.md`, `README.md` |
| **runtime-probed** | Fixed-seed dispatcher / harness run executed | **None** |

## Operator constraints honoured

- No test command, test harness, CI check or full check chain was run (`bun test`, `npm test`, etc.).
- No subagent, nested helper or live model/provider API was invoked.
- No source, test, catalog, config or `lat.md/` file was modified; only the 15 markdown files in `prompt_results/entity-readiness/equipment/subsoiler/` were written.
- The optional fixed-seed public-dispatcher probe was **skipped** (no explicit operator authorization in this session). Runtime behaviour was **not re-probed**; no finding claims a dispatcher path succeeds.
- Prior report files in the target folder were overwritten, not trusted; each prior finding was re-derived from current source and recorded under "Resolved since prior audit" in [findings-and-fixes.md](findings-and-fixes.md).

## Audit decision record

| Item | Value |
|---|---|
| Fixed seed (recorded, not executed) | `subsoiler-audit-2026` |
| Ruleset | `reference` (default; realism-only behaviour not assumed) |
| Opening scenario | `baseline`; `subsoiler` absent from opening fleet, must be acquired |
| Horizon | 365-day single year, 4 phases/day |
| Entity | `subsoiler` — T1 tractor-drawn tillage implement, `till`, 150 hp required, 3 m, 5 kph, 7-day new lead |

## Inspected sources (current, source-verified)

**Design docs (intent only):** `lat.md/state-seams.md` (till depth 5–60 cm / shank spacing 15–120 cm bounds), `lat.md/environmental-systems.md` (deep-compaction carryover / advisory separation), root `README.md`, `CHANGELOG.md`. The implementation-map docs (`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/machinery-labor.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/season-workflows.md`) were treated as intent maps; current status was derived from code. `lat.md/tests/**` was excluded.

**Catalog:** `src/farmbench/catalog/equipment.ts` (`EQUIPMENT_OPERATIONS`, `parseEquipmentCatalog`, `validateMachine`, `assertNoOrphanImplements`, `assertOperationCoverage`), `src/farmbench/catalog/data/equipment.json` (subsoiler row: 900,000/472,500/20,250, 7-day lead, 150 hp, 3 m, 5 kph, `fuel_capacity_l: null`).

**Engine:** `src/farmbench/engine/machinery.ts` (all named helpers: `applyMachineWear`, `weatherWearMultiplier`, `machineWorkRateFactor`, `machineGrounded`, `GROUNDED_CONDITION`, `checkMachineConfigure`, `machineHoursUntilService`, `breakdownHazard`, `machineBreakdownProbability`, `repairDowntimeDays`, `repairQuoteCents`, `machineRepairQuote`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `auctionSettlement`, `machineFuelBurnL`, `dieselQuoteCentsPerL`, `coldStartFailureRisk`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `machineColdExposureLossPct`), `machinery-system.ts` (`createMachinerySystem`, `deepTillFuelUpliftPct`, `regimeFuelUplift`, `applyCalibrationConsequences`, `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure`, `runScheduledMaintenance`, `completeReadyRepairs`, `repossessExpiredLeases`, `tillageImplementBreakageHazard`), `equipment-acquisition.ts`, `calibration.ts`, `fuel-pricing.ts`, `transaction-friction.ts`, `physics.ts`, `soil.ts`, `tillage-policy.ts` (via `registry-work-orders.ts#tillageSystemForbids`), `crop-operations.ts#applyFieldOperationCompletion`, `soil-grading.ts#soilGradingQualityFactor`, `observe.ts#buildObservation` / `observe-views.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`, `tick.ts#runTick`, `ledger.ts#postLedgerEntry`, `scoring.ts#navCore`, `state/invariants.ts#assertStateInvariants`, `state/foundation-seams.ts` (`TILL_SETTINGS_DEFAULTS`, `MACHINE_PHYSICS_BOUNDS`).

**Tools / plumbing:** `tools/registry.ts` (`TOOL_REGISTRY`, `isAgentAdmitted`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`), `tools/registry/machinery.ts` (`machineryToolEntries`, `buy_machine`, `sell_machine`, `lease_machine`), `tools/registry/machinery-logistics.ts` (`lay_up_machine`, `refuel`, `calibrate_equipment`), `tools/registry/machinery-repair.ts#repairToolEntries`, `tools/registry/machinery-configure.ts#configureMachineToolEntry`, `tools/registry/machinery-auction.ts#auctionToolEntries`, `tools/registry-work-orders.ts` (`planDeepTillEffect`, `planOperationCapacity`, no-till / trafficability gates), `tools/registry-work-order-activation.ts` (power gate at activation), `tools/registry-work-order-zones.ts#planForZoneRequest`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/dispatcher.ts` (`validateToolArgs`, `normalizeToolArgKeys`, `invokeToolCore`, post-invoke invariant assertion), `engine/systems.ts` (`createMachinerySystem` registered).

**Caller search:** every named helper in the prompt was searched for live callers. Helpers with no live consumer would have been reported as unwired; the depth (`cultivator_depth`) and tyre calibration consequences, cold-exposure cap, lay-up tool, odometer, deep-till fuel uplift and deep-compaction relief all have live callers in current source.

## What source verification does and does not establish

- **Established:** identity/uniqueness (one `subsoiler` row, no duplicate tool names), catalog prices/lead/hp/width, refusal codes and their non-destructive ordering, arithmetic of wear/breakdown/repair/fuel/auction/NAV helpers, the `deep_till` setting validation and soil settlement path, persistence hooks and invariant placement, and the two mechanics gaps reported as findings.
- **Not established:** that any specific fixed-seed 365-day dispatcher run reaches a terminal state, that the subsoiler is economically profitable in any seed, or that the agent actually receives and acts on every observation. No seed was executed; the recorded seed/ruleset/scenario/horizon are audit bookkeeping only.
- **Stale note handled:** the prompt's "Remaining caveat: the six-night cold-exposure annual cap is still absent" is contradicted by current source (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` defined and enforced). Recorded as resolved, not as an open finding.

Back to the [pack index](README.md).
