# Stage 5 — Machine hold

## Question

Is `MACHINE_HOLD_DAYS` honored before a held order can resume, including through the public resume tools?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume:39-41` names `MACHINE_HOLD_DAYS` as the bound on machine retention for paused orders. `carry-over.ts:16-17,163-206` defines `isStale` as `pausedDays > MACHINE_HOLD_DAYS`, `releaseStaleMachine` dropping the binding, and `reassignStaleMachine` re-binding a stale machine-less pause to a free compatible machine. The header comment (`:1-11`) says the machine stays committed "for a limited hold" and every resume is re-validated.

## What works

- The bound is a real constant (`MACHINE_HOLD_DAYS = 5`, `carry-over.ts:17`) and the boundary is strict: pure probe at seed-1 order state shows `pausedDays=5 → isStale=false`, `pausedDays=6 → isStale=true`, `releaseStaleMachine` returns `machineId:null, stale:true`, and `reassignStaleMachine` rebinds to `combine_class7` (`probe-07-machine-hold.ts` → `boundary`).
- The night pass enforces the release: live-caller chain `engine/scheduler/index.ts:1047` ← `createSchedulerSystem.run` (`:981-986`) ← `runTick` (`tick.ts:92`) ← `endPhase` (`facade.ts:281`) ← dispatcher `end_phase`. Probe: a 6-day-old `paused_weather` order whose machine is out of service (so no auto-resume can clear it) is still `paused_weather` at afternoon/evening, and at the night tick becomes `machineId:null, stale:true` (`nightRelease`).
- `reassignStaleMachine` has a live caller in the scheduler's binding handover (`index.ts:766-790`), so a stale pause can reclaim a free machine before dispatch.
- The tool surface reports the bound indirectly: `get_action_capacity` lists paused orders with `pausedDay` (`scheduler.ts:190-204`).

## What is broken or missing for an AI agent

- **`resume_work_order` ignores the hold entirely.** The tool (`scheduler.ts:1019-1061`) accepts any `machineId` string and calls `resumeWorkOrder` after `autoResumeDecision` succeeds; it never calls `isStale`, `releaseStaleMachine`, or `reassignStaleMachine`. Probe: a stale, machine-less paused order resumed with `machineId:'M-DOES-NOT-EXIST'` → `OK`, final `status:'active'`, `machineId:'M-DOES-NOT-EXIST'`. The scheduler later refuses such a machine, so the agent has activated work that cannot progress.
- **The handover rebind is not capability-checked.** `reassignStaleMachine` only checks pause/staleness/non-empty id (`carry-over.ts:193-206`); the scheduler's free-machine selection (`index.ts:775-783`) filters on condition, `outOfService`, and "not already bound" — the same filter used for queued dispatch (`index.ts:505-510,547-549`) — but neither checks operation capability. Operator qualification is gated (`index.ts:558-574`), machine capability is not. A stale till order can be handed a combine.
- **The hold is effectively bypassed in the common case.** For a trafficable field with a serviceable machine, `resumeWeatherPausedOrders` re-activates a stale pause before the night release ever runs (probe with a full tank: status went `paused_weather → active` at the evening phase with `pausedDay:-5`). The documented "hold then re-bind then resume" sequence is only observable when something else already blocks resume.
- **No agent-visible staleness signal.** `stale` is omitted from `WorkOrderObservation` (`observe.ts:383-404`) and from `get_action_capacity.pausedOrders[]`; the agent cannot tell a held order from a fresh one.

## Fix

1. In `resume_work_order`, reject or rebind stale machine-less orders through `releaseStaleMachine`/`reassignStaleMachine` before `resumeWorkOrder`, and validate that `machineId` names an owned, delivered, serviceable machine capable of `order.operation` (reuse the booking gate).
2. Add the capability filter to `reassignStaleMachine` and the `index.ts:775-783` free-machine scan.
3. In `resumeWeatherPausedOrders`, consult `autoResumeDecision` before re-activating, so a stale hold is released and re-bound through the documented path rather than silently skipped (stage 4).
4. Publish `stale` and the machine-hold deadline in `WorkOrderObservation` and `get_action_capacity.pausedOrders[]`.

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts:16-17,163-206`; `src/farmbench/engine/scheduler/index.ts:505-510,547-549,740-790,1047`; `src/farmbench/tools/registry/scheduler.ts:1019-1061`; `src/farmbench/engine/observe.ts:383-404`; `lat.md/scheduler.md#Carry-over and resume:39-41`; probe `probe-07-machine-hold.ts` (`boundary`, `nightRelease`, `resumeArbitraryMachine`).
