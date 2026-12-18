# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators
in settled work?

> **Probe status:** no fixed-seed `--seed 1` 365-day run was executed in this re-run (operator
> constraint). The answer is derived from the persisted state written by the live paths. A
> 365-day year is the canonical run length (`README.md`: 365 days, 4 phases, 1,460 ticks).

**Contract (`lat.md`):**
- `lat.md/scheduler.md#Carry-over and resume` — pauses, resume conditions and cancellations are
  persisted; `lat.md/scheduler.md#Scheduling loop` — fuel/wear ledger costs and crop completion
  are gated by the scheduler.
- `lat.md/environmental-systems.md#Weather, physics and reachability` — gates are reachable within
  a single 365-day run.

## What works (source-verified)

- Every illegal binding either fails before state change (booking refusals at
  registry-work-order-activation.ts:278-489) or is persisted as a pause with a reason:
  `pauseWorkOrder(order, 'operator', 'operator_exhausted', ...)` (scheduler/index.ts:869-884),
  `operator no longer qualified` (:948-961), `operator_no_show` (:921-936), weather/field pauses
  (:980-1001), plus `WORK_ORDER_PAUSED` notices with `enablingTool`. These fields (`status`,
  `pausedReason`, `pausedDay`, `operatorId`, `machineId`) are the persisted evidence.
- Daylight: `fieldHours` reaches work-order hours through `createSchedulerSystem` (:2530) →
  `runScheduler` (:838-841, :1093-1105); no field work settles at Night without lights. The
  fatigue slip coupling (`slipForOperator`, :1106+) reduces productive hours rather than allowing
  a nameplate pass.
- Settlement only follows progressed orders: `createSchedulerSystem` posts fuel/wear/crop
  completion for `result.progressed` (:2538-2707); a paused order does not progress and so cannot
  settle an illegal pass. `recordCompletedWorkOrder` (:2540) stamps completion.
- Observation surfaces the outcome: `get_observation` publishes non-terminal work orders with
  `operatorQualified`, `operatorFatigue`, `daylightLegal`, `fairness`, `pausedReason` and
  `resumeConditions` (observe-views.ts:4820-4862); the run store persists notices and orders.

**Live-caller chain:** `engine/systems.ts#createStandardSystems` (:161) →
`createSchedulerSystem` (:2282) → `runScheduler` (:2528) → pause/progress/settlement writes
(:869-1105, :2538-2707) → `buildObservation`/`get_observation` (observe.ts:4013,
registry/observe.ts:316).

## What is broken or missing

- **F2 (Medium).** The resume decisions that can rebind an operator into settled work are fed a
  hard-coded `operatorAvailable: true` in two in-tick scheduler passes (:1841, :1943) and in
  `tools/registry/scheduler.ts#resumeContextFor` (:1557, consumed by `activate_work_order` :407,
  `resume_work_order` :1388, `get_work_order_resume` :1225). The `NO_OPERATOR` hold is unreachable
  through those contexts; an outer guard preserves functionality but not the decision truth that
  a 365-day run would show.
- **F1 (Medium).** The owner's persisted continuation threshold (fatigue 90) is weaker than the
  booking threshold (fatigue 90 or wellbeing < 30), so a stressed owner's settled hours can
  reflect work a fresh binding would have refused.
- Fixed-seed evidence was **not regenerated** in this re-run; conclusions rest on static sources.

## Fix

- Apply F1/F2 (shared owner-exhaustion helper; real `operatorAvailable` in all resume contexts).
- When runtime verification is permitted, run a `--seed 1` 365-day harness that asserts: no
  `reserved`/`active`/`complete` order has `operatorQualified === false` or `operatorFatigue >= 90`
  at settle, and no progress is recorded when `daylightLegal === false` and `nightLights` is off.

**Evidence:** source-verified; runtime behavior not re-probed (operator constraint).
