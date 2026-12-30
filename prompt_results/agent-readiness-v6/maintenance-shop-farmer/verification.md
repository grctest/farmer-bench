# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was run (`bun test`, the full check chain and live providers were
explicitly out of scope; a fixed-seed dispatcher probe was not authorized).

## Source symbol anchors

`occurrences` = whole-word hits across `src/**/*.ts` (ripgrep). `exported` = an
export declaration or export list entry in the owning file.

| Anchor | File | Symbol | Exported | Occurrences | Evidence |
|---|---|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 | source-verified |
| `tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 | source-verified |
| `tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 | source-verified |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 | source-verified |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 5 | source-verified |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 | source-verified |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 | source-verified |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 | source-verified |
| `runner/dispatcher.ts#invokeTool` | yes | yes | yes | 41 | source-verified |
| `tools/registry/shop.ts#shopToolEntries` | yes | yes | yes | 3 | source-verified |
| `engine/shop.ts#orderParts` | yes | yes | yes | 3 | source-verified |
| `engine/shop.ts#onHandParts` | yes | yes | yes | 3 | source-verified |
| `engine/shop.ts#maintenanceDue` | yes | yes | yes | 4 | source-verified |
| `engine/shop.ts#openRepairJob` | yes | yes | yes | 3 | source-verified |
| `engine/shop.ts#completeRepairJob` | yes | yes | yes | 3 | source-verified |
| `engine/shop.ts#shopAlerts` | yes | yes | yes | 5 | source-verified |
| `engine/shop.ts#boundedShopJobs` | yes | yes | no (internal) | 3 | source-verified |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 4 | source-verified |
| `engine/machinery.ts#readyTickAfterDays` | yes | yes | yes | 15 | source-verified |
| `engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | yes | 5 | source-verified |
| `engine/machinery.ts#applyMachineWear` | yes | yes | yes | 10 | source-verified |
| `engine/machinery.ts#breakdownHazard` | yes | yes | yes | 8 | source-verified |
| `engine/machinery.ts#rollBreakdown` | yes | yes | yes | 7 | source-verified |
| `engine/machinery.ts#machineGrounded` | yes | yes | yes | 44 | source-verified |
| `engine/machinery.ts#fullConditionValueCents` | yes | yes | yes | 39 | source-verified |
| `engine/machinery.ts#withRecomputedResale` | yes | yes | yes | 21 | source-verified |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | yes | 12 | source-verified |
| `engine/machinery.ts#dealerRepairQuoteCents` | yes | yes | yes | 7 | source-verified |
| `engine/machinery.ts#machineSaleQuoteCents` | yes | yes | yes | 6 | source-verified |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 | source-verified |
| `engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | 13 | source-verified |
| `engine/machinery.ts#machineryNeglectUpliftWithLedger` | yes | yes | yes | 3 | source-verified |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 | source-verified |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 | source-verified |
| `engine/machinery.ts#applyStructureConditionWrite` | yes | yes | yes | 20 | source-verified |
| `engine/fuel-pricing.ts#fuelDeliveryCostCents` | yes | yes | yes | 18 | source-verified |
| `tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | yes | 3 | source-verified |
| `tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 5 | source-verified |
| `tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | 5 | source-verified |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 7 | source-verified |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no (internal) | 2 | source-verified |
| `engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no (internal) | 2 | source-verified |
| `engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE` | yes | yes | yes | 4 | source-verified |
| `engine/machinery-system.ts#settlePivotFireExposure` | yes | yes | no (internal) | 2 | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 34 | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 | source-verified |

`applyMachineOdometer` and `applyMachineLayUp` are module-internal by design; both
have live callers in `createMachinerySystem` (lines 723 and 727), so the "no live
caller" test passes. They are not public exports, which is not a defect.

## Wiring checks (caller exists)

| Symbol | Live caller | Evidence |
|---|---|---|
| `applyMachineWear` | `machinery-system.ts:549,570` | source-verified |
| `breakdownHazard` | `machinery-system.ts:434` | source-verified |
| `rollBreakdown` | `machinery-system.ts:502` | source-verified |
| `machineGrounded` | scheduler dispatch/resume + capacity + observation | source-verified |
| `coldStartFailureRisk` | `machinery-system.ts:378,2787`, `scheduler/machine-capability.ts:295`, `machinery.ts:1755` | source-verified |
| `withRecomputedResale` | `applyMachineWear`, `repairMachine` (shop + direct), `applyMachineFireDamage`, `scenario.ts` | source-verified |
| `machineMaintenanceCostCents` | `schedule_maintenance` preview, `runScheduledMaintenance` debit | source-verified |
| `shopAlerts` | `observe-views.ts:7633` (spread into `buildObservation` alerts) | source-verified |
| `boundedShopJobs` | `openRepairJob`, `bookCustomHireReplacement` | source-verified |
| `settlePivotFireExposure` | `createMachinerySystem` Night pass | source-verified |

## Shop-focused dynamic (source-derived) checks

| Check | Method | Result |
|---|---|---|
| `manage_shop` provider-schema property set | reconstructed `mutationToolArgKeys` + `fallbackArgKeysFor` | `{action, dueDay, dueYearIndex, evidenceComplete}` → **MSH-13** |
| `manage_shop` validation-schema property set | `VALIDATION_ARG_KEYS` includes `raw.all` | accepts `partId`, `quantity`, `machineId`, `jobId`, `hours` → schema/validator mismatch |
| Unique `manage_shop` registration | `TOOL_BY_NAME` duplicate guard | pass (1) |
| Shop phase availability | `availabilityToolsForState` | M/A/E, no prerequisite/available gate |
| `schedule_maintenance` phase | `machineryToolEntries` | `E` only |
| Shop quote vs NAV restored (opening tractor) | arithmetic | shop 1,381,818c / gain 155,455c → **MSH-16** |
| Dealer quote vs NAV restored (same tractor) | arithmetic | 85,500c / gain 155,455c |
| `orderParts` repeat order lead time | code path | `arrivesDay` preserved → **MSH-01** |
| `openRepairJob` bay cap | `bookedHours + 4 > bayHours` | 4 concurrent jobs at default 16 h |
| `openRepairJob` open-job cap | `< MAX_REPAIR_JOBS` | pass |
| `completeRepairJob` early / duplicate | `NOT_READY`, `ALREADY_CONTAINED` | pass |
| Pivot-fire structure resale refresh | structures branch | direct condition write → **MSH-37** |
| `standard` ruleset exists | `RulesetId` type | no (only `realism_v1`) → **MSH-39** |

## Gate summary (per stage)

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Orientation | **fail (MSH-13)** | pass | pass | n/a | partial (MSH-36, MSH-30) | n/a | pass |
| 2 Parts | **fail (MSH-13)** | pass | pass | partial (MSH-01) | partial (MSH-31) | pass | **fail (MSH-01)** |
| 3 Scheduling | pass | pass | pass | pass | pass | pass | pass |
| 4 Repair jobs | **fail (MSH-13)** | pass | pass | **fail (MSH-16)** | partial (MSH-31) | pass | partial (MSH-32, MSH-35) |
| 5 Breakdown avoidance | n/a | pass | pass | pass | pass | pass | pass |
| 6 Value effects | n/a | pass | pass | partial (MSH-16, MSH-37) | pass | pass | pass |
| 7 Profit | n/a | n/a | partial | partial | partial | pass | partial (MSH-01) |

## lat.md references consulted

| Reference | Read | Resolved |
|---|---|---|
| `lat.md/machinery-labor.md` (Shop, parts and preventive maintenance; Machinery wear; Fuel and logistics) | yes | yes |
| `lat.md/scheduler.md` (work orders, capacity, carry-over/resume) | yes | yes |
| `lat.md/finance.md` | yes | yes |
| `lat.md/finance-night.md` | yes | yes |
| `lat.md/scoring.md` | yes | yes |
| `lat.md/tool-catalog.md` | yes | yes |
| `lat.md/tool-plumbing.md` | yes | yes |
| `lat.md/tools.md` | yes | yes |
| `lat.md/lat.md` | yes | yes |
| `lat.md/provenance-integrity.md` | yes | yes |
| root `README.md`, `CHANGELOG.md` | yes | yes |

## What is NOT verified

- No fixed-seed 365-day dispatcher run was executed; every runtime-success claim is
  withheld (`runtime-probed` = none).
- No committed reference artifact was treated as current evidence.
- `bun test`, the check chain and live model providers were not run.
- The prompt's `standard` ruleset cannot be run because it does not exist.
