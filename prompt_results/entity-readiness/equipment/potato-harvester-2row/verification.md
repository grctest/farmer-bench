# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe (`runtime-probed`) was executed.

## Source symbol anchors

Counts are occurrences from a fresh `rg` pass in this audit. "exported" means a top-level `export` binding; an internal helper with at least one live caller is marked internal (not a defect).

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | 4 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#headerCoversCrop` | yes | yes | yes | 14 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 11 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | 12 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | 44 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 17 |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | 9 |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | 13 |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no (internal, 1 caller) | 2 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 8 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no (internal, 1 caller) | 2 |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | no (internal, 1 caller) | 2 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | 15 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | 15 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 12 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` | yes | yes | yes | 4 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | 18 |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | n/a — tool name / object field | 11 |
| `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt` | yes | yes | yes | 5 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no (internal, 1 caller) | 2 |

- Anchors checked: 45
- Missing anchors: 0
- Zero-caller anchors: 0
- Internal (non-exported) helpers with a live internal caller: 5 (`applyMachineLayUp`, `runScheduledMaintenance`, `applyCalibrationConsequences`, `applyMachineOdometer`; `lay_up_machine` is a tool name). These are **not** defects; they are reachable through `createMachinerySystem` and the provider-visible `lay_up_machine` tool.

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/catalog/data/equipment.json` — present (`potato_harvester_2row` at line 864)
- `src/farmbench/catalog/data/crops/potato.json` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/harvest-gates.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry-work-order-activation.ts` — present
- `src/farmbench/tools/registry-work-order-harvest.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Committed tests read (not executed)

| File | Relevance |
|---|---|
| `tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts` | PH2-001..PH2-014: crop scope, stone damage, combine settings, cure forecast, cold start, catalog width/rate |
| `tests/unit/entity-readiness/equipment-beet-defoliator-lifter.test.ts` | the only lifting-window refusal coverage (`OUTSIDE_LIFTING_WINDOW`) |
| `tests/unit/entity-readiness/equipment-potato-planter-4row.test.ts` | the `LEAD_TIME_AFTER_PLANTING_WINDOW` gate this audit found misapplied to the harvester |

## Verification gaps

- No fixed-seed dispatcher probe was run, so no runtime claim is made.
- `bun test` and the full check chain were not run by instruction.
- The economic reconciliation in stage 13 is arithmetic on published constants, not a simulation result.

## Implementation verification (2027-01-02)

Re-run against the shared working tree after HARV-01..HARV-08 were implemented.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-potato-harvester-2row.test.ts` | **23 pass, 0 fail** (14 committed PH2-001..014 tests + 9 new HARV-01..08 regression tests) |
| `bun test tests/unit/engine/workforce.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/engine/stone-bruise-rock-ingestion.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/crop-completion.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` | 36 pass, 0 fail |
| `bun test tests/unit/midfixes-contract-capacity-programs.test.ts` | 3 pass, 0 fail |
| `bunx biome format <touched files>` | clean (applied on the test file; no remaining format errors in this report's changes) |

### New regression coverage in `equipment-potato-harvester-2row.test.ts`

- `HARV-01` — `potato_harvest` hire settles the potato lot at a root rate; `combine_harvest` on a potato field returns `IMPLEMENT_INCOMPATIBLE` with `harvest_field`.
- `HARV-02` — a full `cwt` clamp queues the lift with `CLAMP_FULL` and mints no lot.
- `HARV-03` — day-200 and day-300 buys avoid the planting-window refusal.
- `HARV-04` — used buy stamps condition 58 with a resale basis above 2.5M (no ~2.09M write-down).
- `HARV-05` — `machineNearServiceRateFactor` is 0.9 within 10 h of service and 1.0 fresh.
- `HARV-07` — a passed `equipment_training` exam stamps `operatorQualifiedTiers` with `T2`.
- `HARV-08` — a stone strike on a tractor + lifter binding damages the lifter and leaves the tractor.

### Scope notes

- Shared files are being edited by other entity-readiness workers in parallel; repo-wide suites were not run.
- Two pre-existing, out-of-scope failures were observed in other workers' in-progress shared changes while running neighbouring suites (a harvest-window gate causing `OUTSIDE_HARVEST_WINDOW` in `contractors-custom-combine-harvest.test.ts`, and the `equipment-beet-defoliator-lifter.test.ts` BEET-05 new-buy basis expectation). They are not caused by this report's changes and were not touched.
