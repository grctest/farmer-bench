# Stage 5 — Rest and resume

**Question:** Do sleep/Night settlement, carry-over, `autoResumeDecision`, repair/weather recovery and `activate_work_order` preserve orders across a rest day without auto-resuming operator pauses or cancelling stale orders dishonestly?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `autoResumeDecision`, `applyResumeCancel`, `autoResumePlan` exported | `src/farmbench/engine/scheduler/carry-over.ts` lines 502,600,645 | source-verified | Pass |
| Called by Night scheduler and scheduler tools | `scheduler/index.ts:1445,1526`; `tools/registry/scheduler.ts:347,1105,1245` | source-verified | Pass |
| Night automations run on night phase | `scheduler/index.ts:1858` (`runNightAutomations`) | source-verified | Pass |
| `AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_AUTO_CANCEL_DAYS = 21` | `carry-over.ts:30,48` | source-verified | Pass |
| `pausedKindForReason` distinguishes weather vs operator pauses | `carry-over.ts:233` | source-verified | Pass |
| Breakdown/weather pause alerts name recovery tools | `lat.md/tools.md#Observations` (`repair_machine` + `activate_work_order`) | source-verified | Pass |

## Trace

- **Public tools:** `activate_work_order`, `resume_work_order`, `cancel_work_order`, `repair_machine`, `rest_until_fit`, `advance_one_day`, `get_work_orders`.
- **Handler:** scheduler resume analysis uses one `autoResumeDecision` authority for both tick and tool paths; operator pauses do not auto-resume (`pausedKindForReason`).
- **Engine mutation:** order status transitions, machine hold release (`releaseStaleMachine`), sunk-cost accounting on cancel.
- **Night caller:** `runScheduler` Night pass plus Night automations; notices deduplicated by id.
- **Observation:** paused orders show `reason`, `resumeConditions`, and alerts with enabling tools.
- **Ledger/NAV:** sunk costs stay posted on cancel; no phantom refund.

## What works

Carry-over is now genuinely wired: the same `autoResumeDecision` function is called from the Night scheduler and scheduler tools, so an agent cannot bypass resume conditions through a different path. Stale machine holds and overdue cancels are bounded by days, and recovery alerts name both the repair and activation tools.

## What is broken or missing

Operator-paused orders require explicit `activate_work_order`, and the observation hint can be missed if notice volume is high (notices are capped and critical ones prioritized). A rest day longer than the 21-day stale threshold can cancel a resumable order, so a long injury recovery may destroy work; the threshold is not published in `get_work_orders`.

## Fix

Publish `daysPaused` and `autoCancelInDays` in each paused work-order row and suppress auto-cancel while `isOwnerUnavailable()` is true.

## Regression scenarios

- **Positive:** a weather-paused order auto-resumes on the first eligible Night after conditions clear without a tool call.
- **Negative:** an operator-paused order stays paused after five Nights and requires `activate_work_order`; a stale order is cancelled with its sunk cost visible.
