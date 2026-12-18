# Stage 3 — Work enabled, crop scope and compatibility

**Stage verdict: Fully functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `configure_machine`, `activate_work_order`, work-order creation registered once with exact schemas |
| Reachable | PASS | phase `M/A/E`; enabling tools `buy_machine`/`configure_machine`/`manage_workforce` disclosed |
| Executed | PASS | activation computes `machineCapabilityVerdict` and `checkMachineConfigure` before binding |
| Effective | PASS | `[potato]` scope, power, capability, attach/travel time and 2 ac/h all consume catalog/state truth |
| Observable and recoverable | PASS | `CROP_SCOPE_MISMATCH`, `IMPLEMENT_INCOMPATIBLE`, `DUE_SERVICE`, `MACHINE_LAID_UP`, `MACHINE_NOT_DELIVERED` with enabling tools |
| Settled and durable | PASS | pairing stamped on machine; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action + schema:** `configure_machine { machineId, attachmentId?, headerId?, cropId?, operation?, actualLoadT?, options?, implementWeightKg? }` (TypeBox/handwritten schema); `activate_work_order`; `createOperationWorkOrder` (derives field capacity from catalog row). Symbols: `tools/registry/machinery-configure.ts#configureMachineToolEntry`, `tools/registry-work-order-activation.ts`, `tools/registry-work-orders.ts#createOperationWorkOrder`.
- **Registration/availability:** registry as above; `availableToolsForState` phase-gates; no livestock/prerequisite lock.
- **Handler:** `configure_machine` resolves `resolveFleetBinding` (rejects unknown/out-of-service/grounded/laid-up/undelivered/overdue), checks `headerCoversCrop` up front, calls `checkMachineConfigure`, stamps pairing and switch hours.
- **Engine mutation:** `machinery.ts#checkMachineConfigure` enforces `required_power_hp` (150) against `power_hp`, capability membership, header mount; `ATTACH_SWITCH_HOURS=0.5`, `HEADER_SWITCH_HOURS=1`, `SWITCH_TRAVEL_KMH=8`.
- **Scheduler/Night caller:** `machine-capability.ts#machineCapabilityVerdict` runs at activation and dispatch; root-crop branch requires the *bound* machine/attachment/header to cover `potato` (`headerCoversCrop`, `harvestImplementCoversCrop`); owning a scoped lifter elsewhere is not enough.
- **Persisted state/invariants:** `machine.attachmentId`/`headerId`/`configure`; work-order `configuredAttachmentId`; post-call `assertStateInvariants`.
- **Observation/alert:** `get_machinery_status` exposes `attachmentId`, `headerId`, `configure`, `grounded`, `delivered`; rejection codes name enabling tools.
- **Ledger/NAV:** switch hours/travel accrue to order; no separate price minted.
- **Symbols:** `engine/machinery.ts#checkMachineConfigure`, `#headerCoversCrop`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `#harvestImplementCoversCrop`; `engine/crop-operations.ts#machinePhysicsForOrder`; `engine/scheduler/index.ts` (condition factor); `tools/registry-work-orders.ts` (published `acres_per_hour` → `plan.areaRateAcH = 2`).

## Entity-specific checks

- A harvest order on sugar beet, corn or a grain field is refused: `headerCoversCrop(['potato'], cropId)` fails, and the root-crop branch returns `CROP_SCOPE_MISMATCH`/`IMPLEMENT_INCOMPATIBLE` regardless of caller labels; `workField.cropStand.cropId` is preferred over `effectData.cropId`.
- Compatible `row_crop_tractor_150` (150 hp) is in the opening fleet; underpowered power unit → `IMPLEMENT_INCOMPATIBLE`.
- 2 ac/h follows from catalog `acres_per_hour: 2` (published rate) and 1.8 m width; `machineWorkRateFactor(condition)` and attachment condition scale progress at dispatch; operator qualification/skill gates and crew hours bind or pause with `resume_work_order`.
- `resolveFleetBinding` and `machineCapabilityVerdict` both refuse laid-up, leased-past-term, grounded, undelivered and overdue-service units → no double booking of a committed/leased-out/grounded/laid-up harvester.

## Findings

No stage-specific finding. Back to the [index](README.md).
