# Verification

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree for the irrigation-pivot audit. No runtime probe was executed; all claims are `source-verified`. Evidence classes present: `source-verified` only. `runtime-probed` = none. `committed-artifact` = none. `historical` = prior report only (superseded).

## Fixed scenario recorded for a future probe

| Item | Value |
|---|---|
| Seed | `7` |
| Ruleset | `standard` |
| Opening scenario | default `buildStartingState` (Story County, `irrigated_120` parcel, 120 ac) |
| Horizon | 365 days |
| Authorisation | none — no `bun test`, full check chain or model provider was run |

## Source anchors (all resolved)

| Anchor | File | Symbol | Exported / caller note | Evidence |
|---|---|---|---|---|
| `catalog/equipment.ts#parseEquipmentCatalog` | present | present | exported; live caller | source-verified |
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | present | present | exported; contains `irrigate_run`, `winterise_irrigation` | source-verified |
| `catalog/equipment.ts#validateMachine` | present | present | exported; admits irrigation pivot | source-verified |
| `engine/equipment-acquisition.ts#buyMachine` | present | present | exported; called by `buy_machine` | source-verified |
| `engine/equipment-acquisition.ts#leaseMachineCostCents` | present | present | exported; called by `lease_machine` | source-verified |
| `engine/equipment-acquisition.ts#sellMachine` | present | present | exported; called by `sell_machine` | source-verified |
| `engine/machinery.ts#applyMachineWear` | present | present | exported; called in machinery loop & tests | source-verified |
| `engine/machinery.ts#weatherWearMultiplier` | present | present | exported; called by wear/fuel | source-verified |
| `engine/machinery.ts#breakdownHazard` | present | present | exported; called in machinery loop | source-verified |
| `engine/machinery.ts#machineGrounded` | present | present | exported; called by activation/capability | source-verified |
| `engine/machinery.ts#GROUNDED_CONDITION` | present | present | exported (40) | source-verified |
| `engine/machinery.ts#machineFuelBurnL` | present | present | exported; called by machinery loop | source-verified |
| `engine/machinery.ts#machineHoursUntilService` | present | present | exported; called by service/status | source-verified |
| `engine/machinery.ts#machineMaintenanceCostCents` | present | present | exported; called by Maintenance pass | source-verified |
| `engine/machinery.ts#checkMachineConfigure` | present | present | exported; called by configure tool | source-verified |
| `engine/machinery.ts#coldStartFailureRisk` | present | present | exported; called by capability/cold exposure | source-verified |
| `engine/machinery.ts#machineColdExposureLossPct` | present | present | exported; called by cold exposure | source-verified |
| `engine/calibration.ts#CALIBRATION_KINDS` | present | present | exported; includes `irrigation` | source-verified |
| `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | present | present | exported; `irrigation: 180` | source-verified |
| `engine/machinery.ts#repairDowntimeDays` | present | present | exported; called by `machineRepairQuote` | source-verified |
| `engine/machinery.ts#repairQuoteCents` | present | present | exported; called by `dealerRepairQuoteCents` | source-verified |
| `engine/machinery.ts#repairNetNavCents` | present | present | exported; returned by quote | source-verified |
| `engine/machinery.ts#resaleValueAtCondition` | present | present | exported; called by `realisticResaleValueCents` | source-verified |
| `engine/machinery.ts#realisticResaleValueCents` | present | present | exported; called by sale/auction/NAV | source-verified |
| `engine/machinery.ts#auctionRealisedGrossCents` | present | present | exported; called by auction quote | source-verified |
| `engine/machinery.ts#auctionSettlement` | present | present | exported; called by sale/auction | source-verified |
| `engine/machinery-system.ts#createMachinerySystem` | present | present | exported; per-tick system | source-verified |
| `engine/machinery-system.ts#applyMachineLayUp` | present | present | internal (not exported); live Night caller | source-verified |
| `engine/machinery-system.ts#runScheduledMaintenance` | present | present | internal; live Night caller | source-verified |
| `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | present | present | exported (8,500) | source-verified |
| `engine/machinery.ts#dieselQuoteCentsPerL` | present | present | exported; called by refuel/orders | source-verified |
| `tools/registry/machinery-logistics.ts#refuelToolEntry` | present | present | exported; registry entry | source-verified |
| `tools/registry/machinery.ts#machineryToolEntries` | present | present | exported; registry entries | source-verified |
| `tools/registry/machinery-repair.ts#repairToolEntries` | present | present | exported; registry entries | source-verified |
| `engine/observe.ts#buildObservation` | present | present | exported; observation path | source-verified |
| `engine/tick.ts#runTick` | present | present | exported; tick loop | source-verified |
| `engine/ledger.ts#postLedgerEntry` | present | present | exported; 500+ callers | source-verified |
| `engine/scoring.ts#scoreFarmRun` | present | present | exported; includes machinery NAV | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | present | present | exported; called per tool invoke | source-verified |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | present | present | exported (0.25) | source-verified |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | present | present | exported (4) | source-verified |
| `tools/registry/machinery-logistics.ts#lay_up_machine` | present | present | tool name (registry entry); not a module export | source-verified |
| `engine/water-operations.ts#frostHarvestGateForField` | present | present | exported; called by water operations | source-verified |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | present | present | exported; admits `recommendationId` | source-verified |
| `engine/machinery-system.ts#applyMachineOdometer` | present | present | internal; live every-phase caller | source-verified |

> The prior report listed four internal helpers as findings because they were "not exported". That was incorrect: they are intentional module-private helpers with live callers inside `machinery-system.ts`, and the tool name `lay_up_machine` is a registry name, not a symbol that could be exported. Corrected here and not re-reported as findings.

## Additional symbols verified in this pass

| Symbol | Why checked | Evidence |
|---|---|---|
| `engine/water-rights.ts#checkIrrigationFeasibility` | field-capacity / wilting-point / permit / well gates | source-verified |
| `engine/water-rights.ts#applyIrrigateCompletion` | water-balance mutation and `wastedWaterMm` | source-verified |
| `engine/water-rights.ts#winterisationStatus` / `burstPipeOutcome` / `applyBurstToField` | winterisation deadline and burst state | source-verified |
| `engine/water-rights.ts#pipeBurstIrrigationGate` | physical burst gate | source-verified |
| `engine/water-rights.ts#pivotUniformityFactor` / `walkPivotInspection` | uniformity effect on delivery | source-verified |
| `engine/agronomy.ts#etWaterQualityFactor` / `etWaterQualityCounterfactual` | live yield-stress channel | source-verified |
| `engine/yield.ts#etDeficitYieldFactor` | calibrated Ky yield factor | source-verified |
| `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | wrong-field, grounded, laid-up, cold-start, fuel gates | source-verified |
| `engine/machinery.ts#repairDowntimeDays` / `repairPartsDelayDays` | downtime arithmetic | source-verified |
| `engine/machinery.ts#appraisalResaleCents` (via `transaction-friction.ts`) | auction/NAV depreciation | source-verified |
| `engine/scoring.ts#collectRawSums` | machinery NAV | source-verified |
| `runner/dispatcher.ts#invokeTool` / `invokeToolCore` | validation, rollback, invariants gate | source-verified |

## `lat.md` references

All references named by the prompt resolve: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tools.md#Observations`, `machinery-labor.md`, `machinery-labor.md#Acquisition and auctions`, `machinery-labor.md#Fuel and logistics`, `catalog-domains.md`, `catalog.md`, `catalog-loaders.md`, `land-water.md`, `land-water.md#Farm utilities`, `land-water.md#Irrigation timing`, `weather.md`, `crop-operations.md`, `crop-operations.md#Hauling and storage`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-domains.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md#Tick ordering`.

## Design documents read

Every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read for status.

## What this verification does **not** establish

- No fixed-seed 365-day dispatcher run was executed, so no claim is made that a purchase → delivery → configure → irrigate → winterise → sell sequence succeeds at runtime end to end.
- Economic viability is not established; the source-derived arithmetic in [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) shows it is marginal and depends on drought severity.
- The three Medium capability gaps (F-01, F-02, F-03) and the breakdown economics (F-08) and binary yield branch (F-09) are source-level findings; the tests proposed in [findings-and-fixes.md](findings-and-fixes.md) have not been written or run.

## Summary

| Check | Result |
|---|---|
| Prompt source anchors resolved | 45/45 |
| Additional symbols checked | all resolve |
| Unexported *internal* helpers | 3 (`applyMachineLayUp`, `runScheduledMaintenance`, `applyMachineOdometer`) — intentional, live callers |
| `lat.md` references unresolved | 0 |
| Runtime probes | 0 |
| Files written | 15 (README, 12 stage docs, findings, verification) |
| Source/tests/catalog/config/lat.md modified | none |
