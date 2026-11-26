# Stage 2 — Work enabled and compatibility

Verdict: **Partially functional.** The 150 hp floor and 0.5 h attach time are published and live at one call site, but both the tool-level attachment gate and the scheduler auto-dispatch gate can be bypassed.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| `checkMachineConfigure` returns `IMPLEMENT_INCOMPATIBLE` with reason "implement needs 150 hp but the power unit offers …" | `engine/machinery.ts#checkMachineConfigure:463-497` | source-verified |
| Attach/switch = 0.5 h, header = 1 h, travel 8 kph | `machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`, `#checkMachineConfigure:514-520` | source-verified |
| `machineryToolEntries` exposes `configure_machine`; activation binding resolves optional `attachmentId` | `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `tools/registry-work-order-activation.ts#resolveMachineBinding:753-794` | source-verified |
| Power/capability gate skipped when no attachment id is supplied | `machinery.ts:483-509` (`nextAttachmentId !== undefined` guards both checks); `registry-work-order-activation.ts:764-794` | source-verified (SUB-04) |
| Scheduler auto-dispatch never calls `checkMachineConfigure`; only catalog-fleet capability + grounded/delivered/header checks | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220`; `engine/scheduler/index.ts:748-753, 852` | source-verified (SUB-03) |
| Failed activation is downgraded to `QUEUED` and later rebound by scheduler | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1517-1532`; `scheduler/index.ts:712-858` | source-verified |
| 3 m width used only for transport width, not work capacity | `registry-work-order-activation.ts:876-879` | source-verified |

## Full trace

- **Public tool/action + schema.** `configure_machine` (`machinery-configure.ts`, schema in `input-schema-fallbacks.json` admits `machineId`, `attachmentId`, `operation`, `implementWeightKg`, `options`, `tyrePressureKpa`); `start_work_order`/`activate_work_order` (`tools/registry/scheduler.ts:272,291`, fallback schema admits `attachmentId`, `machineId`, `operatorId`, `operation`).
- **Registration/availability predicate.** One `machineryToolEntries` group; `configureMachineToolEntry` spread at `tools/registry/machinery.ts:679`; no duplicate `till` registration; `availableToolsForState` phase filter only.
- **Handler.** `configure_machine` calls `checkMachineConfigure` (`machinery-configure.ts:143-160`) then stamps `attachmentId`, switches distance onto a bound order (`:361-391`). `activateOperationWorkOrder` calls `resolveMachineBinding` (`registry-work-order-activation.ts:146`, `:753-884`) which calls `checkMachineConfigure` only when an attachment argument exists.
- **Engine mutation.** `checkMachineConfigure` (`machinery.ts:463`); `machineGrounded` (`:401`), `machineDelivered` (`:390`); `applyEffects` posts factory-option price; order `totalDistanceKm/remainingDistanceKm` updated by `check.switchKm`.
- **Scheduler/Night caller.** `createMachinerySystem` applies wear/breakdown to active orders; `machineCapabilityVerdict` (`scheduler/machine-capability.ts:68`) is the single gate used by both `activate_work_order` and scheduler auto-dispatch, but it omits `required_power_hp`.
- **Persisted state + invariants.** `MachineState.attachmentId`, `configure.attachmentId`, `headerId`; `WorkOrderState.machineId/operatorId` must both be non-null at invariant (`state/invariants.ts:462-465`), unique bound machine (`:842`).
- **Observation/alert.** `get_machinery_status` publishes `attachmentId`, `grounded`, `delivered`; activation result returns specific `code`/`reason`; `buildObservation` names `activate_work_order`/`repair_machine` for paused orders.
- **Ledger/NAV settlement.** Factory options post equipment/cash (`machinery-configure.ts:341-358`); switch time adds order distance only — no cash or fuel posting (SUB-10).

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Config and activation tools present once. |
| Reachable | Partial | Gate skippable when `attachmentId` omitted (SUB-04). |
| Executed | Partial | Tool-level power gate real; scheduler rebind bypass (SUB-03). |
| Effective | Partial | Subsoiler need not be attached for `till` to progress. |
| Observable+recoverable | Pass | Specific `IMPLEMENT_INCOMPATIBLE` reason; recovery via configure/attach. |
| Settled+durable | Pass | Attachment stamp persists; invariants hold. |
| Repeatable+economical | Partial | Switch hours not charged as productive time (SUB-10). |

## Findings

SUB-03 (High), SUB-04 (High), SUB-10 (Medium), SUB-01 (High, capacity originates here). See `findings-and-fixes.md`.
