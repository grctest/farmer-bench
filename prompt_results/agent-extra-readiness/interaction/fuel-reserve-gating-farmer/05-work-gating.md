# 05 — Work gating

**Stage goal:** a work order does not bind and run with an empty tank; the
scheduler pauses it until refuel, and the pause is recoverable.

## What works

Three independent gates all read the same tank state:

1. **Activation / dispatch capability gate** —
   `machineCapabilityVerdict` (`scheduler/machine-capability.ts:134`, fuel
   branch at `:306-344`) returns `FUEL_EMPTY` when
   `machine.fuelTankL <= FUEL_TANK_RESERVE_L` (`:314`). It is used by
   `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:143`)
   and by dispatch (`scheduler/index.ts:1059`, `:1236`).
2. **Pre-flight projection** — the same activation path refuses
   `FUEL_RESERVE_INSUFFICIENT` when the first session's projected burn
   (`requiredL`) exceeds `usableL` (`registry-work-order-activation.ts:1076-1103`,
   `probe-03`: required 15.54 L vs usable 1 L).
3. **Per-tick re-validation** — an active order is re-checked each tick
   (`scheduler/index.ts:1059`); if the tank is dry the tick's own draw sets
   `dry` and the order pauses with `pausedReason: "machine refuel — tank dry"`
   (`machinery-system.ts:642-649`), with `FUEL_RESERVE_LOW` published.

Runtime evidence (`probe-03`):

| Scenario | Result |
|---|---|
| Activate with 0 L tank | `FUEL_EMPTY` (`fuelTankL: 0, reserveL: 5, enablingTool: refuel`) |
| Refuel 100 L from yard, activate | `OK` (tank 100, usable 95) |
| Activate with 6 L tank (usable 1) | `FUEL_RESERVE_INSUFFICIENT` (`requiredL: 15.54`) |
| 25 L tank — activate OK, run one phase | tank clamps to 5, order `paused_operator` `"machine refuel — tank dry"`, notice `FUEL_RESERVE_LOW`, progress 77.06% preserved |

The paused order keeps its `machineId`, `progressPct` and coverage; refueling
and re-activating resumes from 77.06% (not from zero).

## What is broken or missing — F1 (high)

The **dry-fuel recovery surface disagrees with the gate**:

- `get_work_order_resume` (`tools/registry/scheduler.ts:1181`) returns
  `{ allowed: true, action: "resume" }` for the dry-paused order.
  `autoResumeDecision` (`scheduler/carry-over.ts:658`) never inspects
  `machine.fuelTankL`, and `resumeContextFor` (`scheduler.ts:1550`) hard-codes
  `operatorAvailable: true` and `allowOperatorResume: true`.
- `resume_work_order` (`scheduler.ts:1317`) then **accepts** the order: it
  returns `OK`, the order becomes `active` with a 5 L tank, and only the next
  `end_phase` re-pauses it — this time with `pausedReason: "FUEL_EMPTY"`.
  `resume_work_order` calls `resumableMachineFor` (`scheduler.ts:1585`), which
  checks condition/out-of-service/claim/capability but **not** fuel.
- Meanwhile `activate_work_order` on the same paused order correctly returns
  `FUEL_EMPTY` (it reaches `activateOperationWorkOrder` → `machineCapabilityVerdict`).

So an agent that follows the documented recovery path
(`get_work_order_resume` → `resume_work_order`) is told the order is resumable
when the tank is dry; only `activate_work_order` gives the true answer. The
engine self-corrects one tick later, so no state is corrupted and no cost is
charged — the defect is a misleading recovery hint and a wasted phase.

## Fixes

- Gate the resume path on the same verdict the activation path uses.
  In `resume_work_order` (`tools/registry/scheduler.ts:1317`), after resolving
  `boundMachine`, run
  `machineCapabilityVerdict(state, order, machine, equipment)` and return its
  `code` (`FUEL_EMPTY`) with `enablingTool: 'refuel'` when it fails — mirroring
  `activateOperationWorkOrder`.
- Add fuel to the resume decision context: before returning `"resume"` in
  `autoResumeDecision`, evaluate the bound machine's fuel (usable litres vs the
  first-session projection used by the pre-flight gate) and return a `hold`
  with `code: 'FUEL_EMPTY'`, `enablingTool: 'refuel'` when dry. That fixes both
  `get_work_order_resume` and `get_night_resume_plan` in one place.
- Optionally include the machine's `fuelTankL`/`usableL` in the
  `get_work_order_resume` payload so the agent can see why a resume is blocked.

## Evidence

- `probes/probe-03-burn-reserve-gating.seed1.out` (`midOrderDry.resumeView`,
  `resumeWorkOrderCode: "OK"`, `statusAfterResumeWorkOrder: "active"`,
  `statusAfterResumeTick: "paused_operator"`,
  `pausedReasonAfterResumeTick: "FUEL_EMPTY"`).
- Source: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`,
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`,
  `src/farmbench/tools/registry/scheduler.ts:1181,1317,1550,1585`.
