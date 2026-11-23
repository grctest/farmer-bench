# Stage 4 — Legal transitions

## Question

Does each documented operation move an order along a permitted edge?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` (lines 9–11) describes the create→advance→complete life cycle; `#Scheduling loop` (lines 31–35) describes qualification and dispatch; `#Carry-over and resume` (37–41) describes pause/resume rules, including that an operator pause is never auto-resumed. `lat.md/simulation.md#Phase clock` says the dispatcher enforces phase gates at the tool boundary.

## What works

- The engine state machine is well formed: `ALLOWED` (`work-orders.ts:324-343`) permits `proposed → {reserved,queued,cancelled}`, `reserved/queued → {active,…}`, `active → {queued,paused_*,complete,cancelled,failed}`, paused → `active/cancelled/failed`, and no outgoing edges from `complete/cancelled/failed`.
- Probe2 drove a legal chain through public tools: `start_work_order` → `proposed`; `activate_work_order {machineId:'utility_tractor_75', operator:'W-owner'}` → `active`; `pause_work_order` → `paused_operator`. Each returned `ok:true` and the state reflected the new status.
- Probe3 drove the engine chain `createWorkOrder → reserveWorkOrder → activateWorkOrder → advanceWorkOrder` and observed `proposed → reserved → active → complete` with `progressPct:100` and both bindings released.
- `resume_work_order` enforces the "operator pause never auto-resumes" rule as a clean domain result: probe2 returned `WORK_ORDER_PAUSED {action:'hold', reason:'operator pauses are never resumed automatically'}` and left status `paused_operator`.
- The nightly auto-resume path exists and works for the reason it supports: probe4b's 40-acre row-crop-tractor order paused on `machine breakdown`, then auto-resumed and reached `complete` at tick 10 (`scheduler/index.ts:858-859` only auto-resumes `paused_operator` with that exact reason).

## What is broken or missing for an AI agent

- **A mechanical refuel pause is mislabelled as an operator pause and therefore never auto-resumes.** `machinery-system.ts:264-270` calls `pauseWorkOrder(order,'operator','machine refuel — tank dry',…)`. Because `autoResumeDecision` never resumes operator pauses and the scheduler's only operator-pause exception is the literal `'machine breakdown'`, the refuel pause is a dead end. Probe4: a 40-acre till order on `utility_tractor_75` paused at tick 1 with `reason:"machine refuel — tank dry"`, `progress:86.4%`, and was **`cancelled` at tick 88**; a full 1460-tick season ended `status:"cancelled"`, `progress:86.3968…`. The agent could have avoided this only by pre-emptively watching fuel and calling `resume_work_order` — but the pause reason does not name the enabling tool (refuel), and `get_work_order_resume` reports the hold rather than a recovery instruction.
- **The legal graph is not advertised to the agent** (see stage 1 / F5), so reaching these edges is trial-and-error.

## Fix

1. Classify a dry tank as an auto-resumable pause: either use `pauseWorkOrder(order,'weather','machine refuel — tank dry',…)` (weather pauses are in the auto-resume set) or add a `'machine refuel — tank dry'` branch beside the `'machine breakdown'` exception at `scheduler/index.ts:858-859` that refills the tank and resumes. Add a seed-1 regression test that a 40-acre utility-tractor till order reaches `complete` rather than `cancelled`.
2. Surface the legal graph and a recovery hint per paused reason (stage 1 fix) so the agent can act before the stale-cancel timer.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#ALLOWED:324-343`, `#reserveWorkOrder:471`, `#activateWorkOrder:486`, `#pauseWorkOrder:527`, `#resumeWorkOrder:553`, `#completeWorkOrder:1055`; `src/farmbench/engine/machinery-system.ts:264-270`; `src/farmbench/engine/scheduler/index.ts:858-859`; probe2 `create/activate/pause/resume`; probe3 `engineLifecycle`; probe4 `season.transitions`/`finalStatus`; probe4b `small_utility`/`big_rowcrop`.
