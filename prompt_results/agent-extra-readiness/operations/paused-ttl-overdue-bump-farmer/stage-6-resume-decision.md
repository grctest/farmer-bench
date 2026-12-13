# Stage 6 - Resume decision

`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (`carry-over.ts:665-774`).

## Decision order (verified against source)

1. Pause TTL at 21 days -> `cancel` with sunk cost (`:685-695`).
2. Closed weather/smoke/lightning/trafficability window -> `hold` with enabling tool and restart delay (`:696-722`).
3. Agronomic window closed -> `cancel` (`:723-730`).
4. Plow-obligation hold (`:731-738`).
5. `paused_operator` and `allowOperatorResume !== true` -> `hold` (`:739-748`).
6. Resume gates with no observed conditions -> `hold`; unmet gates -> `hold` (`:749-765`).
7. No operator -> `hold` (`:766-772`).
8. Otherwise `resume` (`:773`).

## Can a generic path bypass it?

- Manual entries pass `allowOperatorResume: true` through `resumeContextFor` (`registry/scheduler.ts:1536-1547`), used by `resume_work_order` and `activate_work_order` (`:391`, `:1379`). The Night path (`index.ts:2396-2413`) does not, so operator pauses stay held automatically - as documented.
- `activate_work_order` runs the decision before `activateOperationWorkOrder` (`registry/scheduler.ts:391-430`), so a paused order cannot skip re-validation.
- The Night TTL cancel (`index.ts:2281-2296`) runs before the plan, so a cap breach is cancelled even if a decision would have held.

## What works

The state machine is the single re-validation seam for both automatic and manual resume, and the cancel branch books a deterministic sunk cost through `applyResumeCancel` (`:784-830`).

## What is missing

- `autoResumeDecision`'s cancel branch and the Night TTL path are two separate implementations of the same cap (F1 in [stage 3](stage-3-ttl-boundary.md)); keep the shared comparator.
- The manual tool path exposes `reason`/`action` in the envelope but not `enablingTool`/`resumeAfterTick` from a hold decision (`registry/scheduler.ts:415-424` drops them), so the agent cannot see the enabling tool the decision computed.
