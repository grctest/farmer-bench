# Verification

Static re-verification of the current tree on 2026-12-29. Evidence class:
`source-verified` for every row. No runtime probe (fixed-seed dispatcher run) was
performed; no `runtime-probed` claim is made. `lat.md/tests/**`, `lat.md/.cache/**`,
`plans/` and `deferred/` were not consulted for current status.

## Reading set (design docs first)

- `lat.md/flowers.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`,
  `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/weather.md`,
  `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/finance.md`,
  `lat.md/events-markets.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md`, `CHANGELOG.md`.
- Also read the current source before any prior report; prior report contents were
  used only as pointers and were replaced in this folder.

## Anchor verification

| Anchor | File present | Symbol present | Occurrences in file |
|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | 2 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | 4 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#headerCoversCrop` | yes | yes | 1 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | 1 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | 1 |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | yes | 2 |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | 2 |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | 11 |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | yes | 1 |
| `src/farmbench/engine/labor.ts#fatigueGainForHours` | yes | yes | 2 |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes | 2 |
| `src/farmbench/engine/labor.ts#settleWorkerPay` | yes | yes | 1 |
| `src/farmbench/engine/labor.ts#ownerLaborCostCents` | yes | yes | 1 |
| `src/farmbench/engine/labor-system.ts#dailyLaborCycle` | yes | yes | 2 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | 2 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes (module-private, live at line 725) | 2 |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes (module-private, live at line 717) | 2 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | 4 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 1 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | 1 |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | 2 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes (module-private, live at line 729) | 2 |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | 4 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | 3 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | 1 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 4 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 2 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | 10 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | 1 |
| `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (`name: lay_up_machine`) | yes | yes | 1 |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | 2 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes (module-private, live at line 723) | 2 |

## Key source facts re-derived

- `equipment.json` has exactly one `flower_cutter` row:
  `kind:"mower"`, `capabilities:["harvest","cut_flowers"]`,
  `crop_scope:["cut_flowers","sunflower_flowers"]`, prices `850000 / 450000 / 19000`,
  `lead_time_days:7`, `required_power_hp:55`, `acres_per_hour:2.5`.
- `WORK_ORDER_OPERATIONS` does **not** contain `cut_flowers`; `SPECIALTY_FOR_OPERATION`
  maps `harvest → machine_operator` and has no `cut_flowers` key.
- `completeWorkOrder` → `withReleasedBindings` clears `operatorId`; the scheduler
  passes `progressed.order` into `applyCropWorkOrderCompletion`, while
  `progressed.operatorId` holds the worked operator. `applyFlowerHarvestCompletion`
  passes `order.operatorId ?? ''` to `postFlowerCutLabour`.
- `flowerCoolingGate` is used at flower harvest completion; `flowerCoolerCapacityGate`
  (COOLER_FULL) is only used by `hold_flowers`.
- `FLOWER_CUT_HOURS_PER_ACRE` (12/8) and `FLOWER_CUT_STEM_CUT_RATE` (2500 stems/h)
  are separate authorities for the same cut.

## Documented prior items checked

| Prior item | Current status | Evidence |
|---|---|---|
| COMMON-06 `recommendationId` absent from `buy_machine` schema | resolved — fallback admits it | source-verified |
| COMMON-08 lay-up silent no-op | resolved — `lay_up_machine` live, explicit codes, 8500c | source-verified |
| Invariants only at effect/tick boundaries | resolved — dispatcher post-invoke assert | source-verified |
| Odometer only in realism ruleset | resolved — `applyMachineOdometer` every phase | source-verified |
| Missing/stale `flower_cutter` catalog row | resolved — one row, exact scope | source-verified |

## Not verified / blockers

- No fixed-seed 365-day dispatcher run was executed (operator option not taken).
  Therefore no runtime claim is made for reachability, schedule settlement, cash
  balance or economic viability.
- The economic result is **not established**.

## Summary

- Anchors checked: 47
- Missing anchors: 0
- Resolved prior findings: 5
- New open findings: 7 (2 High, 4 Medium, 1 Low)
- Overall verdict: **Partially functional**

## Post-implementation verification (2027-01-02)

Re-verified after implementing FC-F1..FC-F7. Evidence class: `runtime-probed`
(targeted unit/regression tests on the current tree; no full 365-day dispatcher run).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-flower-cutter.test.ts` | pass — 9 tests, 0 fail |
| `bun test tests/cut-hours.test.ts tests/unit/engine/flower-cut-labour-gate.test.ts tests/unit/engine/cut-flowers-entity-readiness.test.ts` | pass — 20 tests, 0 fail |
| `bun test tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts tests/flower-cooler.test.ts tests/unit/engine/sunflower-flowers-entity-readiness.test.ts` | pass — 37 tests, 0 fail |

### Current source facts after the fix

- `applyFlowerHarvestCompletion` resolves the pre-release operator
  (`order.operatorId ?? order.lastOperatorId`) so the scheduler-completed order posts
  the per-cut worker wage; `settleZoneFlowerCutLabour` does the same on the zoned path.
- A booked custom crew (`customCrewCovers`) suppresses the completion labour posting
  and consumes the booking.
- A full cooler (`flowerCoolerCapacityGate`) refuses the cut with `COOLER_FULL` and
  mints no lot; partial room caps the cut and reports the overflow.
- `flowerCutBookedHours` delegates to `flowerCutHoursForAcres` (published acre rate);
  the stem rate is a fallback only.
- `buildObservation`'s whole-field `flowerCutting` block publishes `perCutLabour`
  (crewSize, crewHours, perHandHours, costCents, enablingTool `manage_harvest`) plus the
  existing cut-window `enablingTool` and `gddToNextCut`.
- `postFlowerCutLabour` handles `W-owner` explicitly; an owner-only farm with a booked
  crew settles the cut once, and missing cut gloves refuse with `PPE_REQUIRED`.

### Remaining limitation

Economic viability is still **not established**: no fixed-seed 365-day public-dispatcher
run was executed in this environment. The technical loop is now closed and covered by
targeted regression tests.
