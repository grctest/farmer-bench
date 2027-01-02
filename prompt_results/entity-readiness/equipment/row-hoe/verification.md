# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run; no `bun test` and no live provider call.

## Recorded probe configuration (not executed)

| Field | Value |
|---|---|
| Fixed seed | `row-hoe-audit-1` (planned only, not run) |
| Ruleset | `standard` (`configId: 'standard'`) |
| Opening scenario | `src/farmbench/engine/scenario.ts`: 40-acre field `F-001`, opening fleet, 10,000,000¢ cash |
| Horizon | 365 crop days (1,460 phase ticks) |

## Source symbol anchors (42)

| Anchor | File | Symbol | Exported |
|---|---|---|---|
| `catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes |
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes |
| `tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes |
| `engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes |
| `engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes |
| `engine/machinery.ts#checkMachineConfigure` | yes | yes | yes |
| `engine/machinery.ts#applyMachineWear` | yes | yes | yes |
| `engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes |
| `engine/machinery.ts#breakdownHazard` | yes | yes | yes |
| `engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes |
| `engine/machinery.ts#machineGrounded` | yes | yes | yes |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | yes |
| `engine/machinery.ts#machineHoursUntilService` | yes | yes | yes |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | yes |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | yes |
| `tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes |
| `engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes |
| `engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes |
| `engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes |
| `engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes |
| `engine/machinery-system.ts#applyMachineLayUp` | yes | yes | internal helper (called by Night) |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes |
| `engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | internal helper (called by Night) |
| `engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | internal helper (called by Night) |
| `engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes |
| `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes |
| `tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | yes |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes |
| `engine/observe.ts#buildObservation` | yes | yes | yes |
| `engine/tick.ts#runTick` | yes | yes | yes |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes |
| `tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | provider-visible tool name (not a top-level function) |
| `engine/pests.ts#pestTreatmentChargeCents` | yes | yes | yes |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | internal helper (called every phase) |
| `tools/registry/machinery-auction.ts#auctionToolEntries` | yes | yes | yes |

Summary: 42/42 anchors resolve to a present file and symbol; 5 are intentionally
internal helpers wrapped by the public tools/Night pass.

## Source files cited

- `src/farmbench/catalog/equipment.ts`
- `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/calibration.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/equipment-acquisition.ts`
- `src/farmbench/engine/fuel-pricing.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/workforce.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/machinery-auction.ts`
- `src/farmbench/tools/registry/machinery-configure.ts`
- `src/farmbench/tools/registry/machinery-logistics.ts`
- `src/farmbench/tools/registry/machinery-repair.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/tools/registry-work-orders.ts`

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Runtime claims

- No `runtime-probed` claim appears anywhere in this report.
- Every behavioural assertion is `source-verified`; the arithmetic derivations
  (for example `machineWorkRateFactor(58) = 0.86`) are source-derived from the
  published formulas.

## Summary

- Anchors checked: 42
- Missing anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes: not performed
- Overall verdict: **Functional** (implementation verified by targeted tests;
  economic result not verified).

## Implementation verification (2026-12-29 re-implementation pass)

Targeted test file: `tests/unit/entity-readiness/equipment-row-hoe-fixes.test.ts`
(11 tests, 33 assertions).

| Finding | Test cases | Result |
|---|---|---|
| F-01 `weed` → `machine_operator` | positive map/qualification, negative `SPECIALTY_REQUIRED` | 2 pass |
| F-02 attach switch from `configuredAttachmentId` | positive 0.5 h / +15 km, negative already-stamped 0 | 2 pass |
| F-03 `rowSpacingM` / `workingDepthM` settings + gates | positive 0.75 m bind, negative `ROW_WIDTH_MISMATCH` / `ROW_SPACING_MISMATCH`, negative `HOE_DEPTH_TOO_DEEP` | 3 pass |
| F-04 acquisition date + auction age | positive stamps/age/auction discount, negative no-date age 0 | 2 pass |
| F-05 weed decision band always disclosed | positive opening observation, negative no raw seedbank | 2 pass |

Commands:

- `bun test tests/unit/entity-readiness/equipment-row-hoe-fixes.test.ts` → 11 pass / 0 fail
- `bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` → 40 pass / 0 fail
- `bun test tests/unit/entity-readiness/weeds-weed-seedbank.test.ts` → 12 pass / 0 fail

Pre-existing failures in shared, concurrently edited files (reproduced before
this pass): `equipment-row-hoe.test.ts` (5), `schema-handler-parity.test.ts`
(3), `machinery-configuration-uptime.test.ts` (2).

