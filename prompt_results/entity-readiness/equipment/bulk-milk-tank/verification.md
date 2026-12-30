# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe (fixed-seed dispatcher run) was executed.

## Evidence classes

| Class | Used? | Meaning |
|---|---|---|
| `source-verified` | yes | Read from the current source tree. |
| `committed-artifact` | yes (context only) | Existing committed tests/artifacts are dated evidence, not proof of today's runtime. |
| `historical` | no | No prior report claim was accepted. |
| `runtime-probed` | no | Not executed (requires explicit operator authorization). |

## Prompt-named anchors

| Anchor | File present | Symbol present | Exported | Role |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | catalog load/validate |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | operations enum |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | acquisition append + cash |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | lease pricing |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | acquisition tool surface |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | wear math |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | mud/frozen/forced multipliers |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | cooling degradation |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | grounded below 40 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | 40 constant |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 100 h service |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | implement/header gate (not tank binding) |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | hazard helper (no tank caller) |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 2/4 + parts delay |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | repair price |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | repair surface |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | Night fleet pass |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no (internal) | service Night pass |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no (internal) | auto lay-up |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | no (internal) | work-order calibration |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | includes thermostat |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | thermostat 180 d |
| `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` | yes | yes | yes | production |
| `src/farmbench/engine/dairy-operations.ts#dairyTankTick` | yes | yes | yes | cooling tick |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | general storage (not milk) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | resale |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | auction hammer |
| `src/farmbench/tools/registry/machinery.ts#configureToolEntries` | yes | yes | yes | configure surface |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | tick loop + invariants |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | ledger |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | NAV/scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | full invariants |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 0.25 cold start |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | cold wear factor 4 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | tool name | `layUpToolEntry` (tool `lay_up_machine`) |
| `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` | yes | yes | yes | sale-gate temperature |
| `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` | yes | yes | yes | tank→cooling capacity |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | schema fallback |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no (internal) | odometer, runs every phase |

## New/renamed symbols noted by the prompt

| Symbol | Present | Finding |
|---|---|---|
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes, exported | 0.25; used by `coldStartFailureRisk` and `sprayerWaterFreezeRisk`. |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes, exported | 4; used in the machinery tick wear pass. |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | tool present (`layUpToolEntry`) | explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`; 8,500¢ ledger line. |
| `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` | yes, exported | used by `bulkTankObservation`. |
| `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` | yes, exported | used by `coolerForHerdWithTank`. |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` on post-invoke | confirmed | `src/farmbench/runner/dispatcher.ts:1660`. |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | internal | runs unconditionally on every phase (`machinery-system.ts:723`). |
| `thermostat` in `CALIBRATION_KINDS` | confirmed | 180-day interval and 0.6 lapse factor; see F-TANK-01 for the delivery gap. |

## Source files cited

All 18 files referenced in the prompt exist and were read: `catalog/equipment.ts`,
`catalog/data/equipment.json`, `engine/equipment-acquisition.ts`,
`tools/registry/machinery.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`,
`engine/calibration.ts`, `engine/dairy-operations.ts`,
`engine/storage-logistics.ts`, `engine/observe.ts`, `engine/observe-views.ts`,
`engine/observe-alerts.ts`, `engine/livestock.ts`, `engine/livestock-tick.ts`,
`engine/livestock-tick-helpers.ts`, `tools/registry/machinery-repair.ts`,
`tools/registry/machinery-logistics.ts`, `tools/registry/machinery-auction.ts`,
`tools/registry/animal-care.ts`, `tools/livestock/registry-livestock.ts`,
`tools/livestock/registry-livestock-sales.ts`, `engine/tick.ts`,
`engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`,
`engine/state/invariants-livestock.ts`, `runner/dispatcher.ts`,
`tools/input-schema-fallbacks.ts`.

## lat.md references resolved

`lat.md/machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md`,
`livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `finance.md`,
`state-model.md`, `invariants.md`, `scheduler.md`, `season-workflows.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
`README.md`, `CHANGELOG.md`.

## Runtime probes

None. A fixed-seed public-dispatcher probe (and any 365-day profitability run)
requires explicit operator authorization that was not given. All behavioural
claims above are `source-verified`; no `runtime-probed` claim is made.

## Summary

- Anchors checked: 40 (36 exported, 4 internal helpers present and called)
- Missing anchors: 0
- Missing source files: 0
- Unresolved lat.md references: 0
- Findings: 1 High, 5 Medium, 3 Low
- Overall verdict: **Partially functional**
