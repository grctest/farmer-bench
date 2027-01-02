# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was executed.

## Probe configuration (recorded, not executed)

- Fixed seed: `mechanical-weeder-audit-1`
- Ruleset: `standard`; difficulty `standard`; observability `full`
- Opening scenario: `src/farmbench/engine/scenario.ts` standard opening (field
  `F-001`, 40 ac, starting fleet without a weeder)
- Horizon: 365 crop days (yearIndex 0, 1,460 ticks)

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | 3 |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | 4 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 10 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | 8 |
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
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no | 2 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no | 2 |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | no | 2 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | 14 |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | 14 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | no | 9 |
| `src/farmbench/engine/pests.ts#pestTreatmentChargeCents` | yes | yes | yes | 6 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no | 2 |

Notes: `applyMachineLayUp`, `runScheduledMaintenance`, `applyCalibrationConsequences`
and `applyMachineOdometer` are module-local callers inside `createMachinerySystem`
and are exercised from there; they need not be exported to be live. `lay_up_machine`
is a provider-visible tool entry (`layUpToolEntry`) whose name is not an exported
identifier.

## Source files cited

- `src/farmbench/catalog/data/equipment.json` — present (entry at lines 662-688)
- `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/calibration.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/equipment-acquisition.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry/machinery-configure.ts`
- `src/farmbench/tools/registry/machinery-logistics.ts`
- `src/farmbench/tools/registry/machinery-repair.ts`
- `src/farmbench/tools/registry/machinery-auction.ts`
- `src/farmbench/tools/registry/machinery.ts`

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
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Summary

- Anchors checked: 42
- Missing anchors: 0
- Dead/unwired named helpers: 2 (legacy auction constants, F-03)
- Runtime route not re-probed: all dispatcher/tick/settlement claims are
  `source-verified` only
- Files modified outside `prompt_results/entity-readiness/equipment/mechanical-weeder/`: none

## Implementation pass verification (2027-01-02)

Ran against the shared, parallel-worker-dirty tree after the F-01..F-04 fixes.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-mechanical-weeder-readiness.test.ts` | PASS — 11 pass, 0 fail (F-01 ×4, F-02 ×3, F-03 ×1, F-04 ×3) |
| `bunx biome check tests/unit/entity-readiness/equipment-mechanical-weeder-readiness.test.ts` | PASS — 0 errors (3 warnings, variable-name suggestions) |
| `bunx biome check src/farmbench/engine/observe-views.ts src/farmbench/tools/registry-work-order-activation.ts src/farmbench/engine/machinery.ts tests/unit/entity-readiness/equipment-mechanical-weeder-readiness.test.ts` | PASS after formatting fix — 0 errors |
| `bun test tests/unit/entity-readiness/equipment-mechanical-weeder.test.ts` | Pre-existing failures outside this pass: MW-25-05 (alert id/severity), MW-25-07 (`configure_machine` payload `switchHours`), MW-25-15 (source-string assertion in `machinery-auction.ts`); none touch the changed code paths. 19 pass, 3 fail. |
| `bun test tests/unit/entity-readiness/equipment-row-hoe.test.ts` | Pre-existing failures from another worker's `observe-views.ts` edit (`gddForDay` RangeError in `floweringProjectionFor`), RH-002, RH-014; unrelated to F-01..F-04. 18 pass, 4 fail. |
| `bun test tests/unit/engine/scheduler-gate.test.ts` | Pre-existing failures in spray certification / capacity / trafficability tests from parallel worker edits; unrelated. 9 pass, 9 fail. |

Observed behavioral evidence (from the F-01..F-04 test file):

- fresh standard scenario field (no persisted `weedSeedbank`) → `weedStage: 'small'`,
  `weedPressure: 0.25`, `weedControl.nextEnablingTool: 'start_work_order'`.
- persisted `weedSeedbank: 0.4` → `weedStage: 'medium'`, `weedPressure: 0.6`;
  `0.9` → `weedStage: 'large'` with no `weedControl`; raw seedbank never published.
- `start_work_order(operation:'weed', tool:'mechanical_weeder')` then
  `activate_work_order(machineId: 75 hp tractor, operatorId: 'W-owner')` →
  `switchHoursPending = 0.5`, `configuredAttachmentId = 'mechanical_weeder'`.
- tractor already stamped `attachmentId: 'mechanical_weeder'` → `switchHoursPending = 0`.
- unowned implement → `VALIDATION_ERROR`, state untouched.
- `weatherWearMultiplier`: mud+frozen = 2.5; mud+frozen+override = 3.75;
  frozen only = 1.6; dry warm = 1.
