# 7. Resume probe — repair the machine and reactivate; does a still-in-TTL order resume?

**Verdict: the manual path works; the automatic repair path is a live bypass.**
Calling `resume_work_order` / `activate_work_order` on a still-in-TTL order
after its machine is repaired re-validates through `autoResumeDecision` and
resumes correctly. But a committed repair job persists the bound operator-held
order ids and `completeReadyRepairs` resumes them directly with no re-validation,
so an order past the 21-day TTL or with an unmet gate becomes `active` anyway.

## What the design says

`lat.md/scheduler.md#Carry-over and resume`: a manual `resume_work_order`
rebinds the operator and clears the same availability/qualification gate as a
fresh activation; the re-validation rules apply on every path.
`lat.md/machinery-labor.md` lines 15: the paused operator-held order ids are
persisted with the repair job as `repairResumeWorkOrderIds` and the machinery
system's completion pass resumes exactly that record via
`pausedWorkOrderIdsForMachine`; "an order that cannot resume falls back to the
scheduler's machine-breakdown recovery".

## What the code does

- `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine` handler,
  ~303 and ~386) captures `resumeWorkOrderIds =
  pausedWorkOrderIdsForMachine(state.workOrders, machineId)` and stores them on
  the machine as `repairResumeWorkOrderIds`.
- `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` (lines
  1253–1265) selects **every** `paused_operator` order bound to the machine —
  it does not require `pausedReason === 'machine breakdown'`, and it does not
  filter by TTL or resume gates.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` calls
  `completeReadyRepairs(next, clock)` at line 277. `#completeReadyRepairs`
  (lines 1122–1180) resumes each matching `paused_operator` order with
  `resumeWorkOrder(order, order.operatorId, clock.ticks)` after checking only
  operator availability and field trafficability. There is **no**
  `autoResumeDecision` call, no TTL check, no resume-gate check and no window
  check.
- The scheduler's own "machine breakdown recovery" loop
  (`scheduler/index.ts` ~1888–1975) does call `autoResumeDecision` — and is
  therefore correct — but `completeReadyRepairs` runs on the machinery tick
  (after scheduler, per `systems.ts#standardSystemNames`) and has already
  flipped the order to `active` before that loop sees it.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-repair-resume-and-settlement.seed1.out`:

```json
"pastTtl": {
  "decision": {
    "action": "cancel", "code": "WEATHER_WINDOW_CLOSED",
    "reason": "paused 29 days, past the 21-day cap", "sunkCostCents": 0
  },
  "statusAfterRepairTick": "active",
  "pausedDayAfter": null, "pausedReasonAfter": null,
  "operatorIdAfter": "W-owner"
},
"inTtlUnmetGate": {
  "decision": {
    "action": "hold", "code": "FIELD_NOT_TRAFFICABLE",
    "reason": "resume conditions are not met"
  },
  "statusAfterRepairTick": "active",
  "pausedReasonAfter": null
}
```

The shared decision says `cancel` (TTL) and `hold` (gate), yet the machinery
tick resumes both. This is the exact suspected seam the prompt asked to verify:
a generic resume path bypasses the bounded rules.

## What works

- `resume_work_order` (dispatcher) on a gate-unmet order returns the gate hold;
  after clearing, it resumes (`probes/probe-dispatcher-resume-loop.seed1.out`).
- `activate_work_order` on a paused order calls `autoResumeDecision` before
  `activateOperationWorkOrder` (`registry/scheduler.ts` ~412–450), so the
  manual activation path is bounded.
- The scheduler's repair-recovery loop and Night plan call `autoResumeDecision`.

## Gaps found here

1. **Repair-completion resume bypasses the bounded decision** (F1, High). Fix in
   `completeReadyRepairs`: compute an `autoResumeDecision` per order with the
   same context used by the scheduler repair loop; resume only on `resume`,
   route `cancel` through `applyResumeCancel`, leave `hold` paused.
2. **Repair captures non-breakdown operator pauses** (`pausedWorkOrderIdsForMachine`
   includes any `paused_operator` status). Narrow the capture to
   `pausedReason === 'machine breakdown'` (or a machine-pause flag) so a
   deliberate operator pause is not reactivated by an unrelated repair.
3. **No settlement on bypassed cancels**: if the decision were routed through
   `applyResumeCancel`, the `sunkCostCents: 0` limitation in F7 would still
   apply.

