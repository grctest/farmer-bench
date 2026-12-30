# Stage 3 — Configuration and mount

**Verdict: Partially functional (source-verified).** Evidence class:
`source-verified`; `committed-artifact` for the test drift.

## What is checked

`configure_machine` / `checkMachineConfigure` binds `skid_loader_bucket` with a
0.5 h switch time and 8 kph switch travel; it is `self_propelled` with no
separate power requirement; a job needing a different attachment is refused
with an actionable path.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Tool | `configure_machine` (order 47.5, phase `M/A/E`, domain `machinery`, action `configure`) | source-verified |
| Schema | generated closed schema from `fallbackArgKeysFor('configure_machine')` — admits `machineId`, `attachmentId`, `headerId`, `operation`, `cropId`, `options`, `seedPlateId`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`, `fieldId`, `applicationRateMmPerHour`; **omits** `subTask`/`sub_task`, `actualLoadT`/`actual_load_t`, `misuseOverride` (SLB-L1) | source-verified |
| Handler | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | source-verified |
| Attachment resolution | `resolveFleetBinding(state, id, 'attachmentId')` requires an owned machine (`machineId` or `equipmentId`), refuses `UNKNOWN_MACHINE`, `MACHINE_OUT_OF_SERVICE` (condition ≤ 0 / outOfService / grounded), `MACHINE_LAID_UP`, `MACHINE_NOT_DELIVERED` (lead time or lease expiry), `DUE_SERVICE` | source-verified |
| Gate | `src/farmbench/engine/machinery.ts#checkMachineConfigure` → `constructAttachmentGate` only when `effectiveSubTask` is defined (`subTask` arg, or `operation` one of `grade/dig/lift/carry`); power check skipped (bucket `required_power_hp === null`); capability check when `operation` is given (`capabilities` contains `construct`); header mount check skipped | source-verified |
| Switch cost | `attachChanged → 0.5 h`, `headerChanged → 1 h`; `switchKm = switchHours × travelSpeedKphFor` = `0.5 × 8 = 4 km` (loader `working_speed_kph` null → `FALLBACK_TRAVEL_SPEED_KMH` 8) | source-verified |
| Mount | catalog `mount: "self_propelled"`; `attachmentMount !== 'self_propelled'` guard skips the mount check; `required_power_hp` null so no power requirement | source-verified |
| Stamping | machine `attachmentId` and `configure.attachmentId`; an active bound order receives `switchHoursPending` (+0.5) and `remainingDistanceKm` (+4 km); the operator's day accrues switch hours | source-verified |
| Wrong attachment | `constructAttachmentGate` returns `WRONG_ATTACHMENT` with detail `skid_loader_bucket cannot grade; suitable: dig/lift/carry` when `subTask` (or `operation`) is a non-suitable sub-task; `IMPLEMENT_INCOMPATIBLE` for unknown/self attachment and missing capability | source-verified |
| Work-order bind | `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` also binds via `attachmentId`/`configure` and re-runs `checkMachineConfigure` (**without** `subTask`/`actualLoadT`/`ratedLoadT`) | source-verified |
| Dispatch gate | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` refuses a bucket-scoped job on a bare loader with `IMPLEMENT_INCOMPATIBLE` and `enablingTool: 'configure_machine'`; sibling capability refusal lacks `enablingTool` (SLB-L4) | source-verified |
| Invariants | `boundAttachmentIds` uniqueness across live orders; `configure.attachmentId` bounded id check (`invariants-foundation.ts`) | source-verified |

## Dead loader gate (SLB-H1)

The loader-specific `constructAttachmentGate` inside `machineCapabilityVerdict`
(`machine-capability.ts:477-560`) is gated on
`constructEffect?.subTask !== undefined`. `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts:857-910`) never reads or stamps
`subTask` (it only reads `requiredAttachmentId` and `attachmentKind`) and no
tool stamps `order.actualLoadT`. `configure_machine` reads `subTask`/
`actualLoadT` but the closed schema does not admit them (SLB-L1). Therefore the
sub-task suitability, overload, tip-hazard and loader operator-certification
paths are not reachable through the public surface; only the `operation` label
on `configure_machine` can exercise `constructAttachmentGate`.

## Committed test drift (SLB-M3)

`tests/unit/final-equip-skidloader.test.ts` asserts that
`configure_machine { machineId: loader, attachmentId: bucket }` with no
`operation` returns `IMPLEMENT_INCOMPATIBLE`. Current source does not implement
that refusal — `checkMachineConfigure` only tests capabilities when `operation`
is defined, and the handler has no "single-capability attachment requires an
operation" branch. The committed test and current source disagree.

## Findings

- **SLB-H1** (High) — loader sub-task suitability / overload / operator gate
  dead on the public path.
- **SLB-M3** (Medium) — configure-without-operation test/source drift.
- **SLB-L1** (Low) — schema omits `subTask`/`actualLoadT`/`misuseOverride`.
- **SLB-L4** (Low) — capability refusal lacks `enablingTool`.
