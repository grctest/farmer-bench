# Stage 7 — Bypass probe: can a generic cancel path or a night pass skip the resume decision?

**Verdict: YES — three exits from `paused_*` exist, and one of them ignores every resume gate.**
This is the central defect of the audit.

## Design intent

`lat.md/scheduler.md#Carry-over and resume` calls `autoResumeDecision` "the re-validation state
machine" and says "resume conditions are enforced in every path" (line 172). The prompt's suspected
seam is exactly a path that skips that decision.

## Paths traced (all source-verified)

| Exit from `paused_*` | Goes through `autoResumeDecision`? | Gates applied | Evidence |
|---|---|---|---|
| Dispatch resume (weather/zone) | **Yes** (scheduler/index.ts:1831) | window, observed gates, work window, operator, cap | `resumeWeatherPausedOrders` |
| Gated repair recovery (machine breakdown) | **Yes** (scheduler/index.ts:1933, `allowOperatorResume: true`) | same + operator re-check | `resumeWeatherPausedOrders` 1868–1969 |
| Night resume plan | **Yes** (scheduler/index.ts:2466 → `autoResumePlan`) | window, observed gates, work window, operator, cap; machine/operator re-checked before rebind (2233–2258) | `applyResumeDecisionPlan` |
| Manual `resume_work_order` / `activate_work_order` | **Yes** (registry/scheduler.ts:1388 / 407) | same, operator pause lifted by design | tool handlers |
| **Repair completion** | **NO** | only operator availability + `field.trafficable !== false` | `machinery-system.ts#completeReadyRepairs` 1049–1098 |
| **Night stale/overdue cancel** | **NO** | inline `pausedDays >= 21` / `overdueCancelDue` | `scheduler/index.ts:2354–2417` |
| **Generic `cancel_work_order`** | **NO** | none; cancel is unconditional | `registry/scheduler.ts:533` |

## F2 — repair completion: the destructive bypass

`machinery-system.ts#completeReadyRepairs` (1049–1098) is called from
`createMachinerySystem#run` at line 269 on **every tick**, including Night and interactive phases.
For each id in `machine.repairResumeWorkOrderIds` it calls `resumeWorkOrder` if the order is
`paused_operator`, still has machine and operator bindings, and `operatorCanResumeRepair`
(lines 1026–1043) passes; it additionally refuses an explicitly `trafficable === false` field.
It does **not** call `autoResumeDecision`, `resumeConditionsMet`, `resumeWindowOpen` or the
smoke/lightning work-window gate, and it does not check `pausedReason`.

The id list is stamped by `tools/registry/machinery-repair.ts#repair_machine` (303–306, 386)
from `machinery.ts#pausedWorkOrderIdsForMachine` (1178–1192), which selects **all**
`paused_operator` orders bound to that machine. Consequences for the persona:

1. Pause any field order via `pause_work_order` (always an operator pause), set
   `min_soil_temp: 15` / `wind_below: 5`, then book a routine `repair_machine` on its machine.
2. When `readyTick` elapses, the order goes `active` even if soil is 8 °C and wind is 12 m/s.
3. The correctly gated duplicate loop at `scheduler/index.ts#resumeWeatherPausedOrders`
   (1868–1969) would have held the same order — the two paths disagree.

Fix: replace the direct `resumeWorkOrder` with `autoResumeDecision(order, context)` using the
engine's `observedConditionsForOrder`, `resumeWindowOpen` and `workWindowGateForOrder`, with
`allowOperatorResume: true` only for a genuine `'machine breakdown'` reason; filter the stamped
ids accordingly.

## F5 — night pass: bypasses the single comparator and single cancel path

At `scheduler/index.ts:2354–2360` the Night pass compares `pausedDays(...) >=
AUTO_CANCEL_PAUSED_DAYS` inline and calls `cancelWorkOrder(carried, 'stale_paused_order')`.
`carry-over.ts#isPastAutoCancelThreshold` (99–101), documented as the single comparator for both
paths, is not called; `applyResumeCancel` (750–796) and its `RESUME-CANCEL-*` notice are skipped.
The overdue branch (2398–2417) likewise calls `cancelWorkOrder` directly. Fix: share one
comparator and one cancel helper.

## F12 — generic cancel: explicit agent bypass

`registry/scheduler.ts#cancel_work_order` (503–546) calls `cancelWorkOrder` directly at line 533
for any status. That is a legitimate explicit agent action, but it means the documented "single
cancel path" is false. Add a `cancelledBy: 'agent'` stamp or route paused orders through
`applyResumeCancel` if uniform evidence is required.

## What the prompt's suspicion got right and wrong

The suspected seam is real, but the strongest bypass is **not** the generic cancel — it is the
machinery repair-completion path, which resumes (not cancels) and ignores all resume gates. The
Night pass bypass is also real, but it only cancels already-expired orders (a bounded outcome);
the repair path can resume an order *early*.

## Evidence labels

source-verified for every path and caller chain; no dispatcher probe was re-run, per operator
instruction.
