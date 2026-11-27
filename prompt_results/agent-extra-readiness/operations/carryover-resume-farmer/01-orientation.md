# 01 — Orientation

## Question
Does the agent see paused orders, their resume conditions and age in days?

## Documented intent
Docs: `lat.md/scheduler.md#Carry-over and resume` defines age-based retention and closed resume gates.

## Source-verified trace
`get_action_capacity` (`tools/registry/scheduler.ts`:224-238) emits `pausedOrders` with `pausedDay` and `predictedClearTick` from `carry-over.ts#predictedClearTick`:379; `get_night_resume_plan` (registry/scheduler.ts:1338) emits the full decision plan. `buildObservation` projects work orders/deadlines.

## Runtime probe
Not probed for a paused order; `--seed 1` day-1 capacity probe confirmed the tool's field shape exists.

## Verdict
**WORKS (with caveat):** age and predicted clear tick are visible; the raw `resumeConditions` object is not projected in the capacity view, so an agent must use `get_night_resume_plan` to see why a gate holds.

## Finding and fix
Add `resumeConditions` to the `pausedOrders` readout.

**Fix:** Low
