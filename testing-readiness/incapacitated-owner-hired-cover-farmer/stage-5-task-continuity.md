# Stage 5 — Task continuity

**Verdict: PARTIAL — delegated chores and review are sound; owner-operated orders are not protected from the 21-day stale-pause cancel.**

## Intent

`lat.md/scheduler.md#Supervisor hierarchy` says terminal (`done`/`verified`/`failed`/`refused`) tasks cannot be re-reviewed and `reinstruct_task` applies only to non-terminal tickets; `verify_task` records a manager review and the Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed. `lat.md/scheduler.md#Carry-over and resume` says paused or overdue orders carry forward with bounded auto-cancel and explicit resume rules; an operator pause is never auto-resumed. `lat.md/machinery-labor.md#Worker performance and coaching` documents `reviewThreshold` and `autoVerify`.

## What the code does

- `src/farmbench/engine/delegation.ts#advanceDelegationNight:231` calls `advanceStandingDuties` first (`:235`), then advances overdue tasks; a critical task with no `reviewState` fails closed unless a foreman seam has `autoVerify === true` **and** `taskReviewScore(...) >= reviewThreshold` (`:252-272`).
- `#verifyTask:186` writes `verified` plus `reviewState`; `#reinstructTask:376` rejects terminal `done`/`verified`/`failed` with `TASK_NOT_REINSTRUCTABLE` (`:391-397`) and returns a refused/blocked ticket to `accepted` (`:420-431`); `#delegateWorkOrder:435` validates manager, status, employment, foreman blocklist and spend authority.
- `src/farmbench/engine/scheduler/index.ts:955-969` cancels **every** `paused_operator` order whose `completedClock.day - pausedDay >= AUTO_CANCEL_PAUSED_DAYS` (21, `src/farmbench/engine/scheduler/carry-over.ts#20`) with reason `stale_paused_order`. There is no `isOwnerUnavailable` exemption. `#autoResumeDecision:330` exists but is only called from its own `autoResumePlan` helper (`:387-393`), not by the Night scheduler.
- `operatorQualifiedForOperation` (`scheduler/index.ts:179-192`) is consulted when booking/promoting queued orders and repair auto-resume, **not** at the top of the active-order loop; an owner injured mid-operation is not re-paused (source-traced; needs runtime confirmation for a mid-harvest injury).

## Runtime evidence (seed 1)

`probe3.ts`:

```
A assign_task ... status accepted, workQuality "fair", instructionQuality "vague"
A verify_task true OK
A reinstruct@accepted true OK            (non-terminal)
A reinstruct@verified false TASK_NOT_REINSTRUCTABLE
critical unreviewed at night [{"id":"TASK-0-2-1","status":"failed"}]
```

The last line is a real Night roll with a foreman seam at `reviewThreshold 0.9, autoVerify true`: the critical `ditch_mowing` chore failed closed rather than auto-verifying.

`probe2.ts` scenario B (owner `till` order activated and paused on day 1, then a severity-2 injury, then 22 day advances):

```
B order before injury   [{"id":"WO-001","status":"paused_operator","pausedDay":1}]
B injury                severity 2, recoveryDaysRemaining 21
B order after 22 days   [{"id":"WO-001","status":"cancelled","pausedDay":1}]
```

The owner's queued work was destroyed while the owner was still immobile — the exact period continuity is supposed to cover.

## Lock/unlock ledger

- Remain usable while the owner is down: `assign_task`, `delegate_work_order`, `assign_report`, `verify_task`, `reinstruct_task` (non-terminal), `report_task_blocker`, `request_task_clarification`, `refuse_task`, `get_task_queue`, `get_org_chart` (interactive phases; cf. stage 3 reflection caveat).
- Lose a ticket at a terminal status: `reinstruct_task` and `verify_task` (`TASK_NOT_REINSTRUCTABLE` / `TASK_NOT_REVIEWABLE`).
- Lose a work order after 21 calendar days of `paused_operator`, injury or no injury: the order is `cancelled` with `stale_paused_order`; no owner-injury hold exists, and no resume tool is wired to `autoResumeDecision`.

## Cross-relevance

- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md#High` **S6** and `stage-5-rest-and-resume.md:17-20` record this exact 21-day cancellation, `autoResumeDecision` being unwired, and `paused_operator` conflating injury with choice. Current source (`scheduler/index.ts:955-969`) still has the cancellation, so **S6 is still-open**. The proposed fixes there (skip cancel when `isOwnerUnavailable`, add `paused_owner_injury`, wire resume decisions, `wake_when:'owner_fit'`) remain applicable.
- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md#High` **S7** records that active orders do not recheck operator qualification mid-operation; source still shows no such recheck. Our probes did not injure an owner mid-active-order, so this item is **needs runtime confirmation** beyond the source trace.
- `agent-readiness-v2/large-crew-multi-foreman-farmer/stage-5-task-lifecycle.md` and `findings-and-fixes.md` confirm the reviewed/terminal/fail-closed behaviour is FIXED (CF-3) and `reinstruct_task` non-terminal-only; the probe agrees. CF-7 (read-only tools blocked in reflection) remains a visibility issue for review, not a continuity failure.
- `agent-readiness/implementation-status.md` Wave C confirms the crew/performance wiring; no contradiction.

**Classification:** guarded for task lifecycle and review; **unguarded** for owner-operated work-order continuity during recovery.
