# Verification — The combine (class 9) (`combine_class9`)

## Method and evidence classes

Source-first audit of the current codebase. Every material claim is labelled below. No test command, no CI check and no live model provider was invoked. The optional fixed-seed dispatcher probe was skipped per operator instruction, so runtime behavior was **not re-probed**.

| Class | Meaning | Used here |
|---|---|---|
| source-verified | Read directly from current implementation this audit | Yes — all stage matrices |
| committed-artifact | Checked-in JSON / manifest, dated evidence only | Yes — catalog data, tool-codes, api-manifest |
| historical | Prior report in this folder, lead only | Yes — prior findings table |
| runtime-probed | Dispatcher run with recorded seed | **No** |

## Seed / ruleset / opening / horizon

- Seed `combine-c9-audit` recorded; ruleset `standard`; opening = default benchmark farm (starting fleet omits `combine_class9`); horizon = 365 days / 1,460 ticks. No probe executed with this seed.

## Inspected sources (primary)

- Catalog: `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`; `src/farmbench/catalog/data/equipment.json` (committed-artifact); `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog`.
- Engine: `src/farmbench/engine/machinery.ts` (`applyMachineWear`, `weatherWearMultiplier`, `COLD_WEAR_MULTIPLIER`, `breakdownHazard`, `machineBreakdownProbability`, `machineGrounded`, `GROUNDED_CONDITION`, `machineFuelBurnL`, `machineHoursUntilService`, `machineMaintenanceCostCents`, `checkMachineConfigure`, `headerCoversCrop`, `repairDowntimeDays`, `repairQuoteCents`, `repairNetNavCents`, `repairPartsDelayDays`, `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`, `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `crackedGrainDockPct`, `dieselQuoteCentsPerL`, `machineAvailableOrdinal`, `coldStartFailureRisk`, `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `withRecomputedResale`); `src/farmbench/engine/machinery-system.ts` (`createMachinerySystem`, Night wear/fuel/breakdown pass, `applyCombineLoss`, `applyCalibrationConsequences`, `applyMachineLayUp`, `applyMachineColdExposure`, `applyMachineOdometer`, `MACHINE_LAY_UP_COST_CENTS`); `src/farmbench/engine/calibration.ts` (`CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `calibrationOverdue`); `src/farmbench/engine/equipment-acquisition.ts` (`buyMachine`, `sellMachine`, `leaseMachineCostCents`, `machineTierAllowedFor`); `src/farmbench/engine/harvest.ts` (`headerMismatchOutcome`, `rockIngestionOutcome`, `hasCombineLossApplied`, `combineLossFromSettings`, `ROCK_INGESTION_DAMAGE_CENTS`); `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`; `src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/engine/fuel-pricing.ts` (bulk tiers, 120¢ fallback, 15¢ delivery); `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`; `src/farmbench/engine/drying.ts#safeStorageMoisture`; `src/farmbench/engine/contractor-capacity.ts` (`combine_harvest` pool).
- Tools: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/machinery-logistics.ts` (`unload_grain`, `refuel`, `lay_up_machine`, `calibrate_equipment`), `src/farmbench/tools/registry/machinery-configure.ts#configure_machine`, `src/farmbench/tools/registry/machinery-repair.ts#repair_machine`, `src/farmbench/tools/registry/machinery-auction.ts` (list/settle/relist), `src/farmbench/tools/registry/machinery/hire-contractor.ts#hire_contractor`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/tool-codes.ts` (committed-artifact).
- Cross-cutting: `src/farmbench/runner/dispatcher.ts#invokeToolCore` (post-invoke `assertStateInvariants`), `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`.
- Design docs (intent only): all non-test `lat.md/*.md` read, with focus on `machinery-labor.md`, `crop-operations.md`, `crops.md`, `catalog-domains.md`, `catalog-loaders.md`, `tool-catalog.md`, `tool-plumbing.md`, `weather.md`, `land-water.md`, `finance.md`, `finance-night.md`, `scoring.md`, `simulation.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.

## Registration and schema checks (source-verified / committed-artifact)

Single registration confirmed by direct grep of `name: '<tool>'` for every stage tool: `get_machinery_status` (machinery.ts:638), `buy_machine` (:831), `sell_machine` (:1460), `lease_machine` (:1681), `repair_machine` (machinery-repair.ts:57), `lay_up_machine` (machinery-logistics.ts:1520), `unload_grain` (:616), `refuel` (:799), `calibrate_equipment` (:112), `configure_machine` (machinery-configure.ts:148), `hire_contractor` (hire-contractor.ts:202), `list_machine_auction` (machinery-auction.ts:31), `settle_machine_auction` (:132), `relist_machine_auction` (:390), `schedule_maintenance` (machinery.ts:1612). No duplicate or placeholder/shadow registration found among these.

Provider schema surface: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits `recommendationId` with the snake_case alias (prior COMMON-06 resolved); `lay_up_machine` carries explicit `NO_COVERED_STORAGE` / `SHED_FAILED` codes (committed-artifact `tool-codes.ts`, prior COMMON-08 resolved).

## Resolved since prior audit

### C9-03 / C9-COLD-CAP — annual cold-exposure cap is now enforced (source-verified)

The prior finding said `applyMachineColdExposure` "never caps the number of exposures or the annual total". Current source disproves this:

- `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` still caps a single night at 8% (`min(8, severity × (4 + coldStartRisk × 16))`).
- **New authority:** `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (line 1609).
- **Live consumer:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line 2643) computes `exposureCount` per machine-year from persisted `coldExposureCount` (reset when `lastColdExposureYearIndex` differs) and returns early when `exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`. Each applied night increments `coldExposureCount` (line 2658). Loss still decays as `max(0.1, 1/(1 + count × 0.25))`; with the 6-night cap the worst-case annual total is bounded (~32% at severity 1 with summer-fuel risk).

Thus the "no annual exposure cap" claim is **resolved in current source**. The prompt's post-remediation note lists C9-03 as still Medium; this re-run reports the source-verified reality instead. It is not re-reported as an open finding.

### Other post-remediation items (source-verified, not re-reported)

- COMMON-06 (`recommendationId` absent from the closed `buy_machine` schema) — resolved via `#fallbackArgKeysFor` (buy handler reads it at machinery.ts:999, with `UNKNOWN_RECOMMENDATION` / enablingTool `get_advice` codes).
- COMMON-08 (lay-up as a silent Night no-op) — resolved: `lay_up_machine` returns explicit codes and posts one 8,500¢ ledger line; `applyMachineLayUp` runs in the Night pass (machinery-system.ts:677).
- Invariants at effect/tick boundaries — resolved: `dispatcher.ts` line 1620 calls `assertStateInvariants(nextState)` post-invoke and rejects with `VALIDATION_ERROR` / `INVARIANT_VIOLATION` without committing.
- F-EQ-02 (odometer only in realism ruleset) — resolved: `applyMachineOdometer` runs in the unconditional Night pass.
- Acquisition tank and rotor-loss notice-only claims — resolved: `catalogFuelStamp` fills the 700 L tank at buy; `applyCombineLoss` writes persisted graded lot `quantity`/`valueCents`.

## Not re-probed / limits

- No fixed-seed dispatcher probe: acceptance that a correct agent path reaches a handler, that a full 365-day season reaches terminal state, and that a second season repeats cleanly is **not claimed** (Stage 12 verdict: Not verifiable).
- Source arithmetic can establish the used-NAV defect and the cold-cap resolution; it cannot prove runtime success or per-seed profitability.
- Prior report in this folder was used only to preserve finding IDs; all current findings were re-derived from source.
- No source, test, catalog, config or `lat.md` file was modified.

Back to the [pack index](README.md).
