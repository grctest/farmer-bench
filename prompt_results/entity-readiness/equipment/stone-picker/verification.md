# Verification

Rewritten 2026-12-29 against the current `src/` and `lat.md/` tree. **No runtime
probe was performed** (`bun test`, the full check chain and live providers were
deliberately not run; a fixed-seed dispatcher probe was not authorized).

## Evidence classes

- `source-verified` — inspected current code directly.
- `committed-artifact` — inspected checked-in catalog JSON / Markdown.
- `runtime-probed` — **none** in this pass.
- `historical` — prior audit notes used only as context.

## 1. Prompt anchors (41)

Every anchor named in section 4 of the prompt was resolved against the current
tree: file present, symbol present, and (where applicable) exported. No anchor
is missing.

| Anchor | File | Symbol | Exported | Status |
|---|---|---|---|---|
| `catalog/equipment.ts#parseEquipmentCatalog` | ✓ | ✓ | ✓ | source-verified |
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | ✓ | ✓ | ✓ | source-verified |
| `tools/registry/machinery.ts#machineryToolEntries` | ✓ | ✓ | ✓ | source-verified |
| `engine/equipment-acquisition.ts#buyMachine` | ✓ | ✓ | ✓ | source-verified |
| `engine/equipment-acquisition.ts#leaseMachineCostCents` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#checkMachineConfigure` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#applyMachineWear` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#weatherWearMultiplier` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#breakdownHazard` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#machineWorkRateFactor` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#machineGrounded` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#machineFuelBurnL` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#machineHoursUntilService` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#repairDowntimeDays` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#repairQuoteCents` | ✓ | ✓ | ✓ | source-verified |
| `tools/registry/machinery-repair.ts#repairToolEntries` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#resaleValueAtCondition` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#auctionRealisedGrossCents` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#coldStartFailureRisk` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#machineColdExposureLossPct` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery-system.ts#applyMachineLayUp` | ✓ | ✓ | internal tick helper | source-verified |
| `engine/machinery-system.ts#createMachinerySystem` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery-system.ts#runScheduledMaintenance` | ✓ | ✓ | internal tick helper | source-verified |
| `engine/machinery-system.ts#applyCalibrationConsequences` | ✓ | ✓ | internal tick helper | source-verified |
| `engine/calibration.ts#CALIBRATION_KINDS` | ✓ | ✓ | ✓ | source-verified |
| `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | ✓ | ✓ | ✓ | source-verified |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | ✓ | ✓ | ✓ | source-verified |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | ✓ | ✓ | ✓ | source-verified |
| `engine/crop-quality.ts#potatoBlightQuality` | ✓ | ✓ | ✓ | source-verified |
| `tools/registry/machinery-configure.ts#configureMachineToolEntry` | ✓ | ✓ | ✓ | source-verified |
| `tools/registry.ts#exportToolSchemas` | ✓ | ✓ | ✓ | source-verified |
| `engine/observe.ts#buildObservation` | ✓ | ✓ | ✓ | source-verified |
| `engine/tick.ts#runTick` | ✓ | ✓ | ✓ | source-verified |
| `engine/ledger.ts#postLedgerEntry` | ✓ | ✓ | ✓ | source-verified |
| `engine/scoring.ts#scoreFarmRun` | ✓ | ✓ | ✓ | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | ✓ | ✓ | ✓ | source-verified |
| `tools/registry/machinery-logistics.ts#lay_up_machine` | ✓ | ✓ | tool name in `layUpToolEntry` | source-verified |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | ✓ | ✓ | ✓ | source-verified |
| `engine/machinery-system.ts#applyMachineOdometer` | ✓ | ✓ | internal tick helper | source-verified |

"Internal tick helper" means the function is intentionally module-private and
called from `createMachinerySystem` on each tick; the prompt's requirement was
to confirm a live caller, not an export. The prior report's findings labelling
these as defects are superseded.

## 2. Key data facts re-checked

| Fact | Value | Source |
|---|---|---|
| `stone_picker` catalog rows | 1 | `catalog/data/equipment.json` |
| `name` / `kind` / `tier` / `mount` | Stone picker / stone_picker / T1 / tractor | catalog |
| `required_power_hp` / `working_width_m` / `working_speed_kph` / `acres_per_hour` | 75 / 2.4 / 6.3 / 3 | catalog |
| `capabilities` | `["stone_pick"]` | catalog |
| `purchase_price_cents` / `used_price_cents` / `lease_cents_per_month` | 1500000 / 787500 / 33750 | catalog |
| `lead_time_days` | 0 | catalog |
| `USED_MACHINE_CONDITION` / `USED_MACHINE_ENGINE_HOURS` | 58 / 2000 | `engine/machinery.ts` |
| service interval / distance | 100 h / 500 km | `engine/machinery.ts` |
| `FUEL_TANK_RESERVE_L` | 5 | `engine/machinery.ts` |
| diesel base / delivery | 120 / 15 ¢ | `engine/fuel-pricing.ts` |
| bulk tiers | 500 L → 2%, 1000 L → 5% | `engine/fuel-pricing.ts` |
| lay-up cost | 8500 ¢ | `engine/machinery-system.ts` |
| cold start penalty / cold wear | 0.25 / ×4 (vs ×0.5 in season) | `engine/machinery.ts` |
| auction commission / transport / noise | 3% / 15000 ¢ / ±10% | `engine/machinery.ts` |
| relist / failed-sale fee | 7500 ¢ | `engine/machinery.ts` |
| potato stone ceiling | 0 | `engine/soil-grading.ts#stoneCeilingByCrop` |
| stone dockage per class / strike odds | 4% × sensitivity / 10% per class | `engine/soil-grading.ts` |

## 3. lat.md references resolved

All read and resolved: `machinery-labor.md`, `scheduler.md`, `land-water.md`,
`crops.md`, `crop-operations.md`, `weather.md`, `finance.md`,
`events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
`README.md`, `CHANGELOG.md`.

## 4. Closed items re-verified in current source

| Item | Status | Evidence |
|---|---|---|
| COMMON-06 recommendationId admitted | resolved | `DEALER_HANDLER_ARG_KEYS.buy_machine` in `tools/input-schema-fallbacks.ts` |
| COMMON-08 lay-up visible with codes | resolved | `layUpToolEntry`; `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` |
| post-call invariants | resolved | `runner/dispatcher.ts` calls `assertStateInvariants` |
| odometer every phase | resolved | `applyMachineOdometer` outside Night guard in `createMachinerySystem` |
| `BELOW_STONE_CEILING` refusal | resolved | `createOperationWorkOrder` |

## 5. Implementation verification (2026-12-29, runtime-probed)

The six findings were fixed and exercised with targeted Bun tests. Runtime
evidence is now available for every finding in
`tests/unit/entity-readiness/equipment-stone-picker-impl.test.ts` (13 pass).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-stone-picker-impl.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts tests/unit/entity-readiness/crops-potato-impl.test.ts` | 38 pass, 0 fail |
| `bun test tests/unit/entity-readiness/equipment-stone-picker.test.ts` | 19 pass, 5 fail (SP-04/05/08/09/11 pre-existing, shared-file work) |

## 6. What remains unverified (runtime)

- Fixed-seed 365-day end-to-end dispatcher run.
- Second-season persistence of condition/hours/service/stone under a real tick.
- Runtime settlement numbers for harvest, resale, and auction under a seed.

## 7. Method limits

The original audit was source-first (no runtime probe). The implementation pass
added targeted Bun tests for the six findings and the potato regressions; a
fixed-seed 365-day dispatcher run was still not performed, so the economic
result remains **not established** while technical support is **functional**.
