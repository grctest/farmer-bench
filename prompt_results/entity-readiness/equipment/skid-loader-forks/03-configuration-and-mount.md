# Stage 3 — Configuration and mount

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe. The 0.5 h / 8 kph switch, self-propelled no-power-requirement path and wrong-attachment-by-selector refusal are live; the per-sub-task suitability gate on a construct *work order* is dead (finding FRK-SUBTASK-GATE, High).

Public tool/action: `configure_machine` action `configure`, phase `M/A/E`, order 47.5, domain `machinery`. Single registration: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; included once in `machineryToolEntries` (`machinery.ts:1677`) and exported once as `configureToolEntries` barrel alias (line 103) — alias is not a second `OrderedToolDefinition`. Provider-visible; generated closed schema; `attachmentId`/`attachment_id`, `headerId`/`header_id`, `subTask`/`sub_task`, `actualLoadT`/`actual_load_t`, `misuseOverride`, `operation`, `fieldId`, factory options and `implementWeightKg` are read by the handler and admitted through `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS`.

Handler (`machinery-configure.ts#configureMachineToolEntry.invoke`, lines 154–857):
- Power unit is `machineId`; the attachment is resolved through `resolveFleetBinding` (line 46–141) against owned `state.machinery.machines` by `machineId` **or** `equipmentId`, refusing unknown (`UNKNOWN_MACHINE` + `buy_machine`), out-of-service/grounded (`MACHINE_OUT_OF_SERVICE` + `repair_machine`), lease-expired/not-delivered (`MACHINE_NOT_DELIVERED` + `buy_machine`), laid-up (`MACHINE_LAID_UP` + `unlay_machine`) and overdue service (`DUE_SERVICE` + `schedule_maintenance`). A `skid_loader_forks` record bought in stage 2 is therefore bindable.
- `checkMachineConfigure` (`src/farmbench/engine/machinery.ts#checkMachineConfigure`, line 849–981): `ATTACH_SWITCH_HOURS = 0.5` (line 778) and `SWITCH_TRAVEL_KMH = 8` (line 783); `switchKm = round(0.5 × speed × 100)/100`, speed from `travelSpeedKphFor(machine.equipmentId, catalog)` → catalog `working_speed_kph` null for forks → `FALLBACK_TRAVEL_SPEED_KMH = 8` (line 799/807–818) → switchKm 4.0. Forks `required_power_hp: null` and `power_hp: null` mean the power/implement-capability checks (line 913–939) are skipped, so a self-propelled forks unit has no separate power requirement.
- `subTask` from the caller is validated against `CONSTRUCT_SUB_TASKS` (line 193–198) and passed into `checkMachineConfigure`, which calls `constructAttachmentGate` (`application-constraints.ts#constructAttachmentGate`, line 2001–2036). `ATTACHMENT_CONSTRUCT_SUITABILITY` (line 1972–1979) maps `skid_loader_forks → ['lift','carry']`; `subTask: 'grade'` returns `WRONG_ATTACHMENT` with detail `skid_loader_forks cannot grade; suitable: lift/carry`; with `misuseOverride: true` it returns `misuseHoursUpliftPct = 0.25` (`CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT`, line 1991). `LOADER_OVERLOAD` fires when `actualLoadT > ratedLoadT` (forks rated 1.0 t).
- Switch time is charged to a live bound order (`switchHoursPending`, worker hours and pay) when one exists, otherwise reported as `plannedOnly: true` (line 718–781, 852–854) — configure-before-bind is permitted in current source (the prior FRK-02 claim is resolved; see resolved subsection). Persisted stamps: `machine.attachmentId`, `machine.configure.attachmentId`, and resale recomputation when options are fitted (line 660–693).
- Wrong attachment *by selector* is refused at activation: `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts`, line 385–424) compares `order.effectData.requiredAttachmentId`/`attachmentKind` against the bound attachment's catalog id/kind and returns `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine` (id mismatch) or `buy_machine` (kind mismatch). These selectors are admitted by `start_work_order`'s schema (`registry/scheduler.ts:348–353`).

Dead gate: `machineCapabilityVerdict`'s suitability/overload/operator-safety block (line 435–519) is guarded by `constructEffect?.subTask !== undefined`. No public tool stamps `subTask` into a construct order's `effectData`: `createOperationWorkOrder` (`registry-work-orders.ts:886–894`) sets only `kind`, `structureId`, `conditionGain`, `requiredAttachmentId`, `attachmentKind`; `start_work_order` has no `subTask` property. Consequently a grading/digging construct job that omits `requiredAttachmentId` can bind forks and still complete with a flat +10 condition gain. Source evidence: `grep` of `src/farmbench/tools/**` finds `subTask` only in `machinery-configure.ts`; `subTask` in `work-orders.ts:367` is a type declaration with no writer. This is FRK-SUBTASK-GATE.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | one `configure_machine` registration; provider-visible; handler keys in schema fallback |
| Reachable | PASS | `M/A/E`; owned forks record from stage 2 passes `resolveFleetBinding` |
| Executed | PASS | `checkMachineConfigure` → 0.5 h/8 kph switch; stamps attachment; charges bound order or returns `plannedOnly` |
| Effective | PARTIAL | selector mismatch refused; suitability/overload/operator gate not reached without `effectData.subTask` |
| Observable and recoverable | PASS | `WRONG_ATTACHMENT`, `LOADER_OVERLOAD`, `IMPLEMENT_INCOMPATIBLE` + `configure_machine`/`buy_machine`, `MACHINE_*` codes |
| Settled and durable | PASS | attachment stamp on machine seam, switch hours on order/worker, options posted to equipment/cash, invariants at dispatcher |
| Repeatable and economical | NOT VERIFIED | source-only; no fixed-seed run |

## Trace

`TOOL_REGISTRY` → `availableToolsForState` → `invokeTool` → `configure_machine` handler → `resolveFleetBinding(state, attachmentArg)` → `checkMachineConfigure({powerHp, requiredPowerHp: null, subTask, actualLoadT, ratedLoadT: 1.0, switchTravelKmh: 8})` → `constructAttachmentGate` (catalog suitability) → `state.machinery.machines[index]` stamp + optional `workOrders` switch hours → post-invoke `assertStateInvariants` → activation reads via `machineCapabilityVerdict`. Evidence class: **source-verified**.

Back to the [pack index](README.md).
