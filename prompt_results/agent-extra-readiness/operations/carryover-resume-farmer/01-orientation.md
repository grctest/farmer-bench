# 01 — Orientation

## Question
Does the agent see paused orders, their resume conditions and age in days?

## Documented intent
`lat.md/scheduler.md#Carry-over and resume`: bounded retention, closed resume gates, nightly re-validation.

## Source-verified trace
`src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (lines 225-239) emits `pausedOrders` with `pausedDay` and `predictedClearTick` (from `src/farmbench/engine/scheduler/carry-over.ts#predictedClearTick:379-397`). `get_night_resume_plan` (`registry/scheduler.ts:1354`) emits the full decision plan with reasons. `buildObservation` projects work orders and deadlines. Raw `resumeConditions` is stored on the order (`carry-over.ts#setResumeConditions:123`) but is not projected into the capacity `pausedOrders` rows.

## Runtime probe
**runtime-probed:** `--seed 1` session, `get_action_capacity` → `pausedOrders: []` on a fresh farm; field shape exists. **runtime-probed:** `set_resume_conditions({id:'WO-001',conditions:{min_soil_temp:10}})` → `OK`, persisted `resumeConditions` in result; `get_work_order_resume` reported the order state.

## Verdict
**WORKS (with caveat, Low).** Age and predicted clear tick are visible; raw gates require `get_night_resume_plan` to inspect.

## Fix
Add `resumeConditions` and `daysPaused` to the `pausedOrders` readout.

**Evidence:** source-verified (`registry/scheduler.ts#get_action_capacity`, `carry-over.ts#predictedClearTick`) + runtime-probed (`08-evidence-and-settlement.md`).
