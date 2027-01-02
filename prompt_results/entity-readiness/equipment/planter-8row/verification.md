# Verification — `planter_8row`

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree.

## Evidence classes

- **source-verified** — read directly from the current working tree in this pass.
- **committed-artifact** — only prior committed reports/probes.
- **runtime-probed** — a fixed-seed dispatcher run actually executed.
- **historical** — background only, never used to establish current status.

This pass is **source-verified only**. No dispatcher probe was executed and no
seed/ruleset run is claimed. The opening scenario reference is
`src/farmbench/engine/scenario.ts` (default `configId: 'standard'`, ruleset id
`realism_v1`), 365-day horizon; no fixed seed was selected for a run because no
run was performed.

## Commands used (read-only)

- `rg -n` / `sed -n` over `src/farmbench/engine`, `src/farmbench/tools`,
  `src/farmbench/catalog` and `lat.md/`.
- No build, test, or model-provider commands were run.
- No file under `src/`, `tests/`, catalog data, config or `lat.md/` was edited.

## Prompt-named source anchors

| Anchor | File | Symbol | Current status |
|---|---|---|---|
| `catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | exported, catalog loader |
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | contains `plant` |
| `engine/equipment-acquisition.ts#buyMachine` | yes | yes | exported, live via `buy_machine` |
| `engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | exported, live via `lease_machine` |
| `tools/registry/machinery.ts#machineryToolEntries` | yes | yes | exported |
| `engine/machinery.ts#applyMachineWear` | yes | yes | exported, live from machinery Night pass |
| `engine/machinery.ts#weatherWearMultiplier` | yes | yes | exported |
| `engine/machinery.ts#machineWorkRateFactor` | yes | yes | exported, live in scheduler |
| `engine/machinery.ts#machineGrounded` | yes | yes | exported |
| `engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | 40 |
| `engine/machinery.ts#checkMachineConfigure` | yes | yes | exported, live via `configure_machine` |
| `engine/machinery.ts#machineHoursUntilService` | yes | yes | exported |
| `engine/machinery.ts#breakdownHazard` | yes | yes | exported, live |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | exported |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | exported |
| `tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | exported |
| `tools/registry/machinery.ts#configureToolEntries` | yes | yes | alias exported for `configureMachineToolEntry` |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | exported, live tick system |
| `engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | module-private, called at Night |
| `engine/machinery-system.ts#applyMachineLayUp` | yes | yes | module-private, called at Night |
| `engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | module-private, called each tick |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | module-private, called each tick |
| `engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | includes `planter` |
| `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | `planter: 365` |
| `engine/calibration.ts#planterSeedErrorPct` | yes | yes | 0.12 when overdue |
| `engine/calibration.ts#unevenEmergencePenaltyPct` | yes | yes | `min(1, err²)`, 0.0144 at 0.12 |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | exported |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | exported |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | exported |
| `engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | exported |
| `engine/observe.ts#buildObservation` | yes | yes | exported |
| `engine/machinery.ts#resaleValueAtCondition` | yes | yes | exported |
| `engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | exported |
| `engine/tick.ts#runTick` | yes | yes | exported |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | exported |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | exported |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | exported; called on post-invoke state in dispatcher |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | 0.25 |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | 4 |
| `tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | registry tool entry name |
| `engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | exported, **zero callers** (F-08) |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | exported |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | module-private, live each tick |

No prompt-named anchor is missing.

## Key source facts re-verified

- `src/farmbench/catalog/data/equipment.json`: `planter_8row` = planter T1,
  `capabilities: ["plant"]`, `required_power_hp: 75`, `working_width_m: 6.1`,
  `acres_per_hour: 5`, `purchase_price_cents: 1800000`,
  `used_price_cents: 945000`, `lease_cents_per_month: 40500`,
  `lead_time_days: 0`, `implement_weight_kg: 2800`.
- `starting_fleet`: `planter_8row` condition 65, `engine_hours: null`,
  `resale_value_cents: 1000000`; full-condition basis derived as
  `round(1000000 * 100 / 65) = 1538462`.
- `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000`.
- `MACHINE_FACTORY_OPTIONS`: `no_till_coulter` (250 kg, 45,000¢, requires
  `plant`), `precision_seed_meter` (40 kg, 85,000¢, requires `plant`).
- `GROUNDED_CONDITION = 40`; `MACHINE_SERVICE_INTERVAL_HOURS = 100`;
  `MACHINE_SERVICE_DISTANCE_KM = 500`; `ATTACH_SWITCH_HOURS = 0.5`;
  `MACHINE_LAY_UP_COST_CENTS = 8,500`.
- `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15,000`,
  `AUCTION_MARKET_NOISE_PCT = 0.1`, `AUCTION_RELIST_COST_CENTS = 7,500`,
  `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (floor 0.4).
- Opening structures include a `machine_shed` at 3,000 sq ft (200 sq ft per
  implement), so lay-up is reachable on the default scenario.
- Opening inventory contains one `spare-parts` lot (100,000¢), so the first
  repair is parts-in-stock (0-day delay).

## Not verified (explicitly)

- No fixed-seed 365-day dispatcher run; no runtime probe of any kind.
- No economic reconciliation of purchase/lease, planting, crop outcome or ending
  NAV for this planter.
- No test execution (`bun test` not run, per prompt) and no full check chain.
- No live model provider.

## Prior-artifact note

The stub files that existed in this folder before this pass (dated 2026-12-28)
only checked anchor existence. They were treated as historical/committed
artifacts and were replaced; `prior/` and `probes/` did not exist and were not
created.

## Implementation verification (2027-01-02)

The findings were implemented and re-verified with targeted Bun tests (no full
suite, build, or whole-repo typecheck was run):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-planter-8row.test.ts` | 28 pass / 0 fail |
| `bun test tests/unit/equipfixes-settlement.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-fuel-logistics-farmer.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` | 6 pass / 0 fail |

Runtime-probed behaviours (in the planter-8row test file):

- Zoned plant commit: overdue-planter population 0.88 vs 1.0, lower seed quality;
  precision meter 1.03× and no-till coulter 1.06× yield potential; compaction
  written on the zoned pass.
- Night fuel draw with the bound planter: overdue vs calibrated tank draw ratio
  ≈ 1.08 (8% draft uplift).
- Lease acquisition: leased planter calibrated on delivery and owner hours
  charged (0.25 h).
- Opening fleet: planter carries a day-1 calibration stamp; `get_machinery_status`
  reports no `planter` overdue on day 1 and overdue after 365 days.
- Duplicate acquisition refusal now includes `enablingArgs.machineId`.
- Scheduler planting rate: condition-50 planter completes ~84% of the pass that a
  condition-90 planter finishes.
- `zoneStandPlanterParity`: true on matching settings, false on population
  drift.
- `calibrate_equipment`: second same-day call returns `ALREADY_CALIBRATED` with
  zero worker hours.
- Underpowered-implement verdict returns `enablingTool: 'configure_machine'`.

Related suites exercised for regressions (outside this entity's scope): the
utility-tractor-75 and row-crop-tractor-150 suites still contain pre-existing
resale/condition assertion failures unrelated to this entity's changes.

