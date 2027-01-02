# Verification

Static re-verification on 2026-12-29 against the current `src/`, catalog and `lat.md/` tree.
No runtime probe was run. Every claim in this report is `source-verified`.

## Audit parameters

- Seed: not exercised (a fixed-seed public-dispatcher probe needs explicit operator authorization).
- Ruleset/detail: `realism_v1` / `individual` (single fixed mode from `resolveRunConfig`).
- Opening scenario: `standard`, horizon 365 days.
- Commands used: read-only `rg`, `sed`, `cat`, `wc` against the working tree. No `bun test`, no check chain, no live provider, no source writes.

## The 39 named source anchors

| Anchor (`file#symbol`) | File | Symbol | Exported | Occurrences in file |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | 2 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | 4 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | 1 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | **no** | 2 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | **no** | 2 |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | **no** | 2 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | 3 |
| `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` | yes | yes | yes | 3 |
| `src/farmbench/engine/dairy-operations.ts#dairyTankTick` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | 1 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry/machinery.ts#configureToolEntries` | yes | yes (alias of `configureMachineToolEntry`) | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 4 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 2 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 1 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 1 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 1 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes (tool name; entry is `layUpToolEntry`) | **no** | 2 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | **no** | 2 |

**Result:** 39 checked, 39 resolved. 34 exported, 5 not exported (TMR-F15).

## Additional symbols traced

| Symbol | File | Use |
|---|---|---|
| `mix_tmr` (handler) | `src/farmbench/tools/registry/inputs.ts:618` | TMR mix, top-dress, fuel, wear |
| `TMR_COMPONENTS` / `evaluateRation` | `src/farmbench/engine/livestock-ration.ts` | ration completeness |
| `herdDiscipline` / `DAIRY_TMR_HEALTH_PENALTY_MAX` | `src/farmbench/engine/livestock-husbandry.ts` | milk + health cut |
| `productUnitsPerHead` | `src/farmbench/engine/livestock-tick-helpers.ts` | TMR top-dress on milk |
| `milkAndBlock` / `saleGateForHerd` | `dairy-operations.ts` / `livestock-cohorts.ts` | withdrawal/SCC/temp gating |
| `refuelToolEntry` (`refuel`) | `machinery-logistics.ts:771` | refuses the tankless-catalog wagon |
| `fuelBurnAgainstReserve` / `fuelConsumptionPosting` | `machinery.ts` | reserve floor and fuel ledger |
| `machineRepairQuote` / `postOnceKeyedLedgerEntry` | `machinery.ts` / `ledger.ts` | once-only repair settlement |
| `auctionSettlement` / `machineryAuctionQuoteFor` | `machinery.ts` / `machinery-auction.ts` | 3% + 15,000 c, reserve, relist |
| `availableToolsForState` | `tools/registry.ts:1100` | `LIVESTOCK_ONLY_TOOLS` gate for `mix_tmr` |
| `assertStateInvariants` call site | `runner/dispatcher.ts:1660` | post-invoke state validation |

## `lat.md` references consulted

All non-test Markdown files directly under `lat.md/` (excluding `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md` were read. The audit relied most heavily on:

- `lat.md/machinery-labor.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`, `lat.md/catalog.md`
- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/finance.md`, `lat.md/state-model.md`, `lat.md/invariants.md`
- `lat.md/scheduler.md`, `lat.md/season-workflows.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`

## Summary

- 39/39 named anchors resolve.
- 5 anchors are module-private or tool-name-only (TMR-F15).
- Fixed-seed dispatcher probe: not performed (blocker: requires explicit operator authorization).
- Runtime success is therefore **not** claimed.

## Implementation verification (2026-01-02)

Targeted checks run after implementing every finding. No test was weakened to
pass; all changes are in `src/` plus the regression file
`tests/unit/entity-readiness/equipment-tmr-mixer.test.ts` (TM-11..TM-19 added).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-tmr-mixer.test.ts` | **33 pass, 0 fail** (131 expects) |
| `bun test tests/unit/fuel-reserve-gating-farmer.test.ts tests/unit/entity-readiness/input-tmr-ration.test.ts` | **21 pass, 0 fail** |
| `bun test tests/unit/engine/wear-breakdown-capacity-readiness.test.ts` | **5 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` | **49 pass, 0 fail** |
| export probe for `applyCalibrationConsequences`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineOdometer` | all four are exported functions |

Unrelated failures observed on the shared concurrent tree (outside this report):
`tests/unit/runner/cold-start-lens.test.ts` (NAV delta equality),
`tests/unit/tools/registry-inventory.test.ts` (canonical tool union),
`tests/unit/agent-readiness-v6-ration-fcr-farmer.test.ts` RF-08,
`tests/unit/equipfixes-machinery.test.ts` (cold exposure / `optionIds`).

Fixed-seed 365-day dispatcher probe: still **not performed** (requires explicit
operator authorization); economic viability remains unclaimed.
