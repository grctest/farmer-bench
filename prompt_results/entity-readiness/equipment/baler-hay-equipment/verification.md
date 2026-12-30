# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Method

- Source-first: read `lat.md/` (all non-test Markdown), root `README.md` and `CHANGELOG.md`, then traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- Every `src/...ts#symbol` named in the prompt was resolved in the current tree (file present, symbol present, exported status recorded).
- No `bun test`, full check chain, model provider or fixed-seed dispatcher probe was executed.
- `src/`, tests, catalogs, config and `lat.md/` were not modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | line 191 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | line 8; `bale_straw` 22, `bale_forage` 25 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | line 49 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | line 159 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | line 252 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | line 166 |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | line 362 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | line 767 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | line 640 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | line 894 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | line 227 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | line 288 |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | line 1059 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | line 1090 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | yes | |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | line 266 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | **no** | module-private Night pass (line 2829) |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | **no** | module-private Night pass (line 2599) |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | **no** | module-private Night pass (line 1288) |
| `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | yes | yes | **no** | module-private Night pass (line 2721) |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | **no** | module-private every-phase pass (line 2518) |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | line 39 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | line 76 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | line 1645 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | line 925 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | line 1627 |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | line 1499 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | line 5509 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | line 493 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | line 2058 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | line 83 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | line 150 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | line 1408 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | line 256 |
| `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | yes | yes | yes | line 1363 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | line 1594 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | n/a | tool-name literal in `layUpToolEntry` |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | **no** | see above |

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/forage.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/fuel-pricing.ts` — present
- `src/farmbench/engine/transaction-friction.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-work-order-forage.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery-auction.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Arithmetic checks recorded (`source-derived`)

| Check | Result |
|---|---|
| Used baler NAV: `3,500,000 × 0.58 × (1 − 0.4 − 0.1) × 0.75` | **761,250¢** vs 1,837,500¢ paid (F-BAL-02) |
| Baler field capacity: `1.5 m × 6 kph × 0.8 ÷ (hectare conversion)` | positive `areaRateAcH` derived from the published width |
| Diesel delivered: `(120 + 15) × (1 − tier)` | 132.3¢ @500 L, 128.25¢ @1000 L, 135¢ @<500 L |
| Cold exposure ceiling: `min(8, severity × (4 + 0.25×16))` | ≤8%/night, ×0.8 night 2, ×0.667 night 3, capped 6 nights/yr |
| Auction realisation: `appraisal × (1 + noise)`, noise ∈ [−0.1, 0.1] | bounded to persisted NAV mark ×1.1 |

## Summary

- Anchors checked: 40
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported (module-private by design): 6
- lat.md references unresolved: 0
- Runtime probes executed: 0
