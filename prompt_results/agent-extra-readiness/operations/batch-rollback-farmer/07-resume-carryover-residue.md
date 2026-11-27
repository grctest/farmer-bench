# Stage 7 — Resume/carry-over residue

## Question

Do work-order carry-over fields inside `run.state` survive because `run` is held by reference?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume:37-41` describes paused/overdue orders carrying forward with bounded auto-cancel and explicit resume rules, naming `setResumeConditions`, `resumeConditionsMet`, `MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, and `autoResumeDecision`. `lat.md/state-model.md#Core and extensions:9-11` places scheduling state in `FarmCore`. The prompt's suspicion is that because `snapshotSessionMutable` stores `run: session.run` by reference (`session-snapshot.ts:71`), a seam living only in `run.state` may escape rollback.

## What works

- The suspected residue does **not** reproduce on the current tree. `FarmRun` is an immutable record (`facade.ts:61-68`) and `invokeToolCore:1388` reassigns `session.run = {...session.run, state: nextState}` on every successful step, so the snapshot's by-reference `run` still points at the pre-batch state object. `restoreSessionMutable:106` restores that object reference.
- Probe: in one `--seed 1` session, `start_work_order` seeded `WO-001`. `invokeBatch([start_work_order(acres:12), set_resume_conditions(WO-001,{min_soil_temp:99}), failing_call])` returned `ok:true` for the first two steps (data showed `WO-002` and `min_soil_temp:99`), but after restore `state.workOrders` contained only `WO-001` with `resumeConditions: null`; the order-array hash `2206d23d…` was identical before and after (`probe-09-rollback.ts` scenario 1).
- Full-state confirmation: `canonicalHash(run.state)` before the failed batch was `9a9a3687…` and after was `9a9a3687…`; replaying only the two successful steps in a control batch changed the state, proving those steps really mutate state when allowed (`probe-09-full.ts`).
- Carry-over fields are observable through the public tool surface: after a committed `set_resume_conditions`, `get_work_orders` returned `resumeConditions: {min_soil_temp: 99}` and `pausedDay` (`probe-09-grid.ts` `observability`). `get_work_order_resume` reports the decision (`action`, `autoCancelPausedDays: 21`).

## What is broken or missing for an AI agent

- The compact `get_observation` view does not expose carry-over fields: its 13-key `workOrders` projection omits `resumeConditions`, `pausedDay`, `overdueBumps`, and `stale` (orientation probe), so the agent must use a second tool to confirm the rollback it cares about.
- The rollback is correct only because of an unenforced immutability convention. `snapshotSessionMutable:71` stores a live reference; if any present or future handler mutates its `state` argument in place (e.g., `state.workOrders[0].status = ...` and returns the same object), the mutation would be visible through `snapshot.run` and survive `restoreSessionMutable`. No such handler exists today (source scan), but there is no dev-mode guard or test preventing one.
- The carry-over helpers named in the docs do not themselves run inside the batch: `setResumeConditions`/`resumeConditionsMet` (`carry-over.ts:90,111`) are called by tool handlers, while `autoResumeDecision` (`:330`) is a night/tool decision path. That is consistent with the docs, but means a batch that only calls `set_resume_conditions` cannot exercise auto-cancel/resume settlement — that happens on later Night ticks.

## Fix

1. Add `resumeConditions`, `pausedDay`, `overdueBumps`, and `stale` to `WorkOrderObservation` and its projection in `engine/observe.ts#buildObservation`.
2. Enforce immutability at the dispatcher boundary: `deepFreeze(session.run.state)` before `tool.invoke` in `invokeToolCore:1308` (dev builds), or change `snapshotSessionMutable` to capture `structuredClone(session.run.state)` and have `restoreSessionMutable` assign it, removing the reliance on handler discipline.
3. Add a regression test that a failed batch containing `set_resume_conditions` restores `resumeConditions` to its pre-batch value (the scenario-1 probe is the template).

## Evidence citations

`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:67-99` (`run: session.run` at `:71`), `#restoreSessionMutable:102-149` (`session.run = snapshot.run` at `:106`); `src/farmbench/runner/dispatcher.ts#invokeToolCore:1308,1388`; `src/farmbench/engine/facade.ts#FarmRun:61-68`; `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions:90`, `#resumeConditionsMet:111`, `#autoResumeDecision:330`; `src/farmbench/tools/registry/observe.ts#get_work_orders:368`; `--seed 1` probes `probe-09-rollback.ts` scenario 1, `probe-09-full.ts` `fullState`, `probe-09-grid.ts` `observability`, orientation probe `workOrderViewKeys`.
