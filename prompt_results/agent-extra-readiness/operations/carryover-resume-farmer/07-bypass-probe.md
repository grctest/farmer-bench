# 7. Bypass probe — can a generic path skip the resume decision?

**Verdict: one live bypass found.** The repair-completion seam in
`src/farmbench/engine/machinery-system.ts#completeReadyRepairs` calls
`resumeWorkOrder` directly, so a `paused_operator` order whose repair finishes
becomes `active` even when the bounded decision says it should already be
cancelled and its resume conditions are unmet. Everything else routes through
`autoResumeDecision`.

## What the design says

The prompt's suspected seam is that "the resume decision may be bypassed by
generic cancel paths and night passes". `lat.md/scheduler.md#Scheduling loop`
states the Night tick "cancels paused orders past the age cap…". The code comment
on `completeReadyRepairs` says the completion pass "resumes exactly that record"
and that "an order that cannot resume falls back to the scheduler's
machine-breakdown recovery"; that fallback still goes through
`autoResumeDecision`.

## Live resume call sites (all of them)

| call site | gate |
|---|---|
| `src/farmbench/tools/registry/scheduler.ts` `resume_work_order` (order 45) | `autoResumeDecision` |
| `src/farmbench/tools/registry/scheduler.ts` `activate_work_order` (order 12) | `autoResumeDecision` for a paused order, then `activateOperationWorkOrder` |
| `src/farmbench/engine/scheduler/index.ts` ~1854 (`resumeWeatherPausedOrders`) | `autoResumeDecision` |
| `src/farmbench/engine/scheduler/index.ts` ~1956 (machine-breakdown recovery) | `autoResumeDecision` |
| `src/farmbench/engine/scheduler/index.ts` ~2276 (`applyResumeDecisionPlan`) | precomputed `autoResumeDecision` |
| `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | **no decision** — `resumeWorkOrder` when the passed order is paused |
| `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` | **no decision** — direct `resumeWorkOrder` |

The generic `cancel_work_order` tool bypasses the decision by design: it calls
`cancelWorkOrder` + `restoreTransplantBatchAfterAbandonedPlanting` with no
decision. That is an agent-initiated cancellation, not an escape from a bound,
so it is not counted as a defect.

`activateOperationWorkOrder` has other callers (`registry-work-orders.ts`,
`registry-work-order-zones.ts`, `logistics.ts`, `registry/scheduler.ts` verify
path), but they pass fresh or proposed orders, so its paused branch is not a
live bypass today. It is still a latent one if any caller ever hands it a paused
order.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-repair-bypass.seed1.ts` / `.out`: a seed-1 `paused_operator` order
with `pausedDay: 1`, `resumeConditions: { min_soil_temp: 50 }`, bound to
`grain_truck_25t`, and a machine record with
`outOfService: true, readyTick: 116, repairResumeWorkOrderIds: ["WO-REPAIR"]` was
driven through the real `createMachinerySystem()` tick at day 30.

```json
"autoResumeDecisionBeforeTick": {
  "action": "cancel", "code": "WEATHER_WINDOW_CLOSED",
  "reason": "paused 29 days, past the 21-day cap", "sunkCostCents": 0
},
"orderAfterRepairTick": {
  "status": "active", "machineId": "grain_truck_25t",
  "operatorId": "W-owner", "pausedDay": null, "pausedReason": null,
  "resumeConditions": { "min_soil_temp": 50 }
}
```

The same order that `autoResumeDecision` says must cancel (past the 21-day cap,
gate unmet) is reactivated by the repair completion. The live tool chain is
real: `src/farmbench/tools/registry/machinery-repair.ts` calls
`pausedWorkOrderIdsForMachine` (capturing every `paused_operator` order bound to
the machine regardless of age or gate) and stores it on the machine as
`repairResumeWorkOrderIds`, which `completeReadyRepairs` consumes.

## Other findings in this area

- **`pausedKindForReason` / `isPausedKind` have no live caller.**
  `src/farmbench/engine/scheduler/carry-over.ts#pausedKindForReason` documents
  "Pause tools use this, never a literal", but the only `pause_work_order` handler
  (`src/farmbench/tools/registry/scheduler.ts`) passes the literal `'operator'`.
  The helpers are referenced only by
  `tests/unit/w3-power.test.ts`. Either wire them into `pause_work_order` or drop
  the comment.
- **`pause_work_order` loses weather/zone semantics.** With the literal kind, a
  `"storm warning"` pause becomes `paused_operator`, which the Night path will
  never auto-resume (confirmed in
  `probes/probe-orientation-conditions.seed1.out`: `pausedStatusAfterWeatherReason:
  "paused_operator"`).
- **`completeReadyRepairs` also ignores `windowOpen`.** A closed agronomic
  window, unmet resume gates and the past-cap TTL are all skipped by that path.
