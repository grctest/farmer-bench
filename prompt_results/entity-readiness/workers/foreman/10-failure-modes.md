# 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Stage verdict: Partially functional (source-verified).**

## Trace

| Mode | Mechanism | Recovery |
|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:434`) drives `rollTaskAttendance` in `assign_task` (`NO_SHOW`) and the scheduler (`operator_no_show` pauses the order). | Task/order queued; reassign via `delegate_work_order` then `activate_work_order`. |
| Injury | Night `rollInjury` → `injury`; `workerAvailable` false. | Rest until `daysRemaining` drains; reroute work. |
| Quit | Morale ≤ 15 + `resignationRisk` draw → `employed: false`, `resignedDay`. | Reports heal to the owner via `managerFor`; hire replacement. |
| Failed review | `verifyTask(outcome: 'bad')` → `reviewed_bad`, `failedReviewWithholdingCents` escrow. | Re-instruct, re-verify; escrow released on a later `ok`. |
| Night unreviewed critical | `advanceDelegationNight` → `failed`, `ISSUE_FOUND`, withheld wages. | Owner may re-open via `verify_task`; no crash, no cash mint. |
| Full span | `assignReport` → `SPAN_EXCEEDED`, no seam written. | Move an existing report or hire another supervisor. |
| Blocked op | `FOREMAN_NOT_AUTHORISED`, order stays queued. | Owner delegates. |
| Refusal | `refuse_task` → `status: 'refused'`; intended to hold. | **Broken:** Night converts refused critical tickets (FOR-06). |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Real seeded no-show/injury/quit paths (not notices) | source-verified |
| Guard paths reject specifically and are non-destructive | source-verified |
| No cash mint or harness throw on the rejection paths | source-verified (no ledger write on rejection; invariants re-checked each tick) |
| Runtime roll | not re-probed |

## Gaps

- **FOR-06 (High):** critical refusals do not hold.
- **FOR-09 (Low):** some gate rejections lack a next-step hint.
