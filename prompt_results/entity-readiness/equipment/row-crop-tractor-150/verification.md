# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Evidence parameters

| Parameter | Value |
|---|---|
| Seed | `farmbench` (dispatcher default; `context?.seed ?? 'farmbench'`) |
| Ruleset | default (no realism-only gate applied; odometer and cold pass are unconditional) |
| Opening scenario | default scenario (`src/farmbench/engine/scenario.ts#buildScenario`), starting fleet includes `row_crop_tractor_150` at condition 55 / 5800 engine hours |
| Horizon | 365-day crop year (`DAYS_PER_CROP_YEAR`) |

Runtime was not probed because a fixed-seed public-dispatcher probe requires explicit operator authorization.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | 3 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | 5 |
| `src/farmbench/catalog/equipment.ts#validateMachine` | yes | yes | yes | 2 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 10 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | 8 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | 44 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | 11 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 17 |
| `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | 3 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | 12 |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | yes | yes | yes | 13 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | yes | 14 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | 13 |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibration.ts#planterSeedErrorPct` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibration.ts#overlapWastePct` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibration.ts#unevenEmergencePenaltyPct` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no | 2 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no | 2 |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | yes | 19 |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | 9 |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | no | 9 |
| `src/farmbench/engine/machinery.ts#travelSpeedKphFor` | yes | yes | yes | 5 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no | 2 |

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/catalog.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md#Machinery wear` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/machinery-labor.md#Acquisition and auctions` | yes |
| `lat.md/machinery-labor.md#Fuel and logistics` | yes |
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/core-primitives.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/simulation.md#Tick ordering` | yes |

## Re-check of prior implementation-note caveats

| Caveat | Current-source finding |
|---|---|
| COMMON-06 `recommendationId` | Resolved; admitted by `fallbackArgKeysFor` and validated in `buy_machine`. |
| COMMON-08 lay-up no-op | Resolved; explicit codes + single 8,500¢ ledger line. |
| invariants at post-invoke | Resolved; dispatcher runs `assertStateInvariants` after invoke and rolls back. |
| F-EQ-02 odometer | Resolved; `applyMachineOdometer` runs unconditionally every tick. |
| RT1-01 used NAV basis | **Open** (see F-02). |
| RT1-03 cold-exposure annual cap | **Resolved** — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` is live in `applyMachineColdExposure`. |
| F-EQ-03 / RT1-04 switch travel speed | **Open** (see F-03). |

## Arithmetic spot-checks (source-derived)

- `weatherWearMultiplier({ waterFraction: 0.85 })` = 2.5; frozen (<2 °C) = 1.6; forced override multiplies by 1.5; cold-season `wearFactor` = `COLD_WEAR_MULTIPLIER` 4 vs warm 0.5 (`src/farmbench/engine/machinery-system.ts`).
- `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` exactly as specified (`applyMachineWear`).
- `breakdownHazard` = `min(0.25, 0.01 + 0.15 × (100 − condition)/100 × min(1, hours/10))`; `machineBreakdownProbability` caps the uplifted total at 0.6.
- `machineFuelBurnL(1, 14)` = 14 L; tank capacity 250 L from catalog `fuel_capacity_l`; reserve floor 5 L (`FUEL_TANK_RESERVE_L`).
- `auctionSettlement(gross)`: commission = round(gross × 0.03), transport = 15,000¢, net = max(0, gross − commission − transport).
- `leaseMachineCostCents(157500, 12)` = 1,890,000¢; month-1 charge 157,500¢, 11 scheduled payments.
- Used purchase: 3,675,000¢ paid; `realisticResaleValueCents` at condition 58 / 2,000 h = 1,522,500¢ (F-02).

## Summary

- Anchors checked: 46
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 4 (intentional internal helpers)
- lat.md references unresolved: 0
- Runtime probes: 0

## Implementation verification (2026-12-29)

Targeted probes run after the finding fixes landed (no full suite, no build).

| Check | Command | Result |
|---|---|---|
| Engine/tool probe for F-01, F-02, F-03 | `bun /tmp/probe-rc150.ts` | pass — F-01 wrecked 5 d / healthy 2 d; F-02 used price 3,675,000 → basis 10,560,345 → resale 2,756,250; new price 7,000,000 → basis 7,000,000; F-03 catalog 30 kph, `switchKm` 15 |
| Finding regressions F-01..F-07 | `bun test tests/unit/entity-readiness/equipment-row-crop-tractor-150-impl.test.ts` | 12 pass, 0 fail |
| Entity acceptance file | `bun test tests/unit/entity-readiness/equipment-row-crop-tractor-150.test.ts` | 23 pass, 7 fail — all seven failures are shared-engine behaviour owned by other entity passes (see findings-and-fixes.md "Pre-existing acceptance-test drift"); none are F-01..F-07 |

### Finding evidence (probe values)

- F-01: `repairDowntimeDays({breakdownCondition:10, ...stocked, dealer, no express}) === 5`; condition 80 ⇒ `2`; `machineRepairQuote({breakdown:true})` forwards `machine.condition` so the queue tracks condition.
- F-02: `buy_machine{used:true}` mints `fullConditionValueCents = usedMarketFullConditionBasisCents(3_675_000, 58, 2000, 0) = 10_560_345` and `resaleValueCents = 2_756_250` (75% of paid price); new `buy_machine` mints basis = purchase price 7,000,000.
- F-03: `travelSpeedKphFor('row_crop_tractor_150', catalog) === 30`; `checkMachineConfigure` default fallback `SWITCH_TRAVEL_KMH === 8`; documented single rating at `travelSpeedKphFor`.
- F-04: no `AUCTION_AGE_DEPRECIATION_PER_YEAR` / `AUCTION_MIN_AGE_FACTOR` symbol left in `src/farmbench/engine/machinery.ts`.
- F-05: `refuel` tool description states the 5 L reserve is a machine-tank floor, not yard stock.
- F-06: `machineTierAllowedFor(bare, 'T2') === false`; with `operatorQualifiedTiers: ['T2']` ⇒ `true`; `workforce.ts` writes the stamp on the `equipment_training` exam.
- F-07: `checkMachineConfigure({powerHp:150, requiredPowerHp:200})` ⇒ `IMPLEMENT_INCOMPATIBLE` (200/150 hp pair); 150-hp `planter_16row` binds.
