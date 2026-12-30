# 1. Orientation — can the agent see paused/overdue status, counters and rules?

**Verdict: works with gaps.** A paused order is visible on the observation,
`get_work_orders`, `get_work_order_resume` and `get_night_resume_plan`. The
computed `pausedDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`
and `windowOpen` fields are published. The gaps are split facts: the compact
`carryover` slice does not include `resumeConditions`, the work-order rows do
not include computed day counters, and no view publishes remaining days to the
cancel boundary.

## What the design says

`lat.md/scheduler.md#Carry-over and resume` promises paused or overdue orders
carry forward with bounded auto-cancel and explicit resume rules;
`MACHINE_HOLD_DAYS` is 5 and `AUTO_CANCEL_PAUSED_DAYS` is 21; the overdue bump
cap is 7 `one-per-night visibility boosts`. `lat.md/tools.md#Observations` says
`buildObservation` projects work orders, alerts, notices and deadlines into one
view, and `lat.md/tools.md#Dispatcher sessions` says tools are the sole mutation
path.

## What the code does

- `src/farmbench/engine/observe.ts#carryoverObservation` (lines 5206–5245)
  filters orders that are paused, overdue or stale-year and emits `id`, `status`,
  `operation`, `machineId`, `pausedReason`, `pausedDay`/`pausedYearIndex`,
  `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`,
  `bumpCap`, `autoCancelDays`, `windowOpen` and `nextEnablingTool`.
- `src/farmbench/engine/observe-views.ts#buildObservationContext`
  (lines ~7338–7420) emits the `workOrders` rows with `pausedReason`, `status`,
  `pausedDay`, `pausedYearIndex`, `resumeConditions`, `priority`, `basePriority`,
  `overdueBumps`, `bumpCap`, `bumpsRemaining` and `nextBumpPriority`.
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` exposes paged
  read-only `get_work_orders` (raw order state); `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
  exposes read-only `get_work_order_resume` (phase `*`) and
  `get_night_resume_plan` (phase `N`).
- `src/farmbench/tools/registry/scheduler.ts#resumeContextFor` supplies the
  resume read for `get_work_order_resume`; it returns `action`, `decisionCode`,
  `reason`, `sunkCostCents` and `autoCancelPausedDays`.

## Probe evidence — `runtime-probed (dispatcher)`

`probes/probe-dispatcher-resume-loop.seed1.out` (seed 1, order paused on day 1):

```json
"carryoverObservation": {
  "id": "WO-001", "status": "paused_operator",
  "pausedReason": "storm warning", "pausedDay": 1,
  "pausedDays": 0, "machineHoldRemainingDays": 5,
  "overdueDays": 0, "overdueBumps": 0, "bumpCap": 7,
  "autoCancelDays": 21, "windowOpen": true,
  "nextEnablingTool": "resume_work_order"
}
```

Field-presence checks captured in the same output:

```json
"carryoverFields": {
  "hasPausedDays": true, "hasOverdueDays": true, "hasBumpCap": true,
  "hasAutoCancelDays": true, "hasResumeConditions": false,
  "hasDaysUntilCancel": false
},
"observationWorkOrderFields": {
  "hasOverdueBumps": true, "hasBumpCap": true, "hasBumpsRemaining": true,
  "hasNextBumpPriority": true, "hasBasePriority": true,
  "hasPausedDay": true, "hasPausedDays": false, "hasOverdueDays": false
},
"workOrderListFields": {
  "hasPausedDay": true, "hasPausedYearIndex": true,
  "hasResumeConditions": true, "hasPausedDays": false,
  "hasOverdueDays": false, "hasOverdueBumps": false,
  "hasBumpCap": false, "hasBumpsRemaining": false,
  "hasNextBumpPriority": false
}
```

`probes/probe-night-plan.seed1.out` shows the Night plan order carries
`pausedDay`, `pausedReason` and `resumeConditions`, while the decision is a
`hold` until the gate clears (then incorrectly `resume` — see stage 6).

## Gaps found here

1. **Paused facts are split across three surfaces.** `carryover` has the
   computed counters but not `resumeConditions`; `workOrders`/`get_work_orders`
   have the gate but not `pausedDays`/`overdueDays`. An agent must join two
   payloads to know "why held and how long until cancel" (F9).
2. **No countdown to either cancel boundary.** The agent sees `pausedDays` and
   `autoCancelDays`, and `overdueDays`, but must subtract itself. No
   `daysUntilPausedCancel` / `daysUntilOverdueCancel` is published (F9).
3. **The Night plan tool misstates the automatic outcome.** With no gates
   attached, `get_night_resume_plan` reports `plannedResumes: 1` resp.
   `decision: resume` for an operator pause, whereas the real Night pass holds
   operator pauses; an agent that plans from this read will be wrong (F3).
4. **`pause_work_order` never produces a weather pause**, so the "paused by
   weather" orientation branch is unreachable from the pause tool (F4).

