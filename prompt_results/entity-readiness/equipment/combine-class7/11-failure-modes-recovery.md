# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | all rejection codes are in `tool-codes.ts#TOOL_RESULT_CODES` and registered enabling tools are provider-visible |
| Reachable | PASS | each failure is produced by a live gate on persisted state |
| Executed | PASS | handlers return before mutating state on rejection; dispatcher validates before invoke |
| Effective | PASS | accepted retries mutate the intended state; rejected calls leave it untouched |
| Observable and recoverable | PASS | specific codes with `enablingTool`/`alternative` hints |
| Settled and durable | PASS | invariant check post-invoke; failed invokes do not commit state |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Failure | Code / gate (exact source) | Enabling path |
|---|---|---|
| Breakdown | `machinery-system.ts#createMachinerySystem` roll → `outOfService` + `readyTick`; `MACHINE_GROUNDED` notice | `repair_machine`, `schedule_maintenance` |
| Empty tank | `scheduler/machine-capability.ts#machineCapabilityVerdict` `FUEL_EMPTY` (≤5 L); `refuelToolEntry` `INSUFFICIENT_FUNDS`/`TANK_FULL` | `refuel`, `borrow_operating_line` |
| Full grain tank | `machineCapabilityVerdict` `GRAIN_TANK_FULL` | `unload_grain` |
| Mismatched header | `machinery-configure.ts#configureMachineToolEntry` and `machine-capability.ts` `IMPLEMENT_INCOMPATIBLE` | `configure_machine` |
| Out-of-window settings | `registry-work-order-harvest.ts#combineSettingsInBounds`, `registry-work-order-activation.ts` `COMBINE_SETTINGS_OUT_OF_BOUNDS` | `configure_machine` (bounds disclosed) |
| Overdue calibration | `calibration.ts#calibrationOverdue` → loss in `machinery-system.ts#applyCombineLoss`; `calibrateToolEntry` `CALIBRATION_NOT_APPLICABLE`/`FROZEN_GROUND`/`MACHINE_LAID_UP` | `calibrate_equipment` |
| Rock ingestion | `harvest.ts#rockIngestionOutcome` 25,000¢ + 2 days; `applyHarvestDowntime` | `repair_machine` |
| Mud/frozen field | `machinery-system.ts` frozen pause + `weatherWearMultiplier`; `machine-capability.ts` cold/frozen gates | `refuel` (winter grade), `trafficOverride` (priced) |
| Cold-start refusal | `coldStartFailureRisk` → `COLD_START_REFUSED` | `refuel` (winter grade) |
| Missing parts | `repairPartsDelayDays` (0/5/2) disclosed in `repair_machine` result; `NO_OPERATOR`/`INSUFFICIENT_SKILL` | `manage_workforce`, `order_parts` via shop |
| Lien-blocked sale | `lender.ts#lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` | `release_lien` |

## Entity-specific checks

- Dispatcher flow: `src/farmbench/runner/dispatcher.ts#invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs` → handler; exceptions become `HARNESS_ERROR`, agent input mistakes become `VALIDATION_ERROR` (lines 1534–1588).
- Non-destructive rejections: handlers return `{ state, code, data }` with the original state before any mutation; `assertStateInvariants(nextState)` runs only on a changed/committed state (lines 1618–1640), and a batch rollback restores session state and transcript together.
- All codes above are present in `src/farmbench/tools/tool-codes.ts`; enabling hints resolve through `src/farmbench/engine/observe-alerts.ts#ENABLING_TOOL_BY_CODE`.

## Findings

- No stage-specific finding. (The absence of a proactive grain-tank observation is a visibility gap, not a failed rejection path; see C7-TANK-OBS in Stage 5.)

Back to the [index](README.md).
