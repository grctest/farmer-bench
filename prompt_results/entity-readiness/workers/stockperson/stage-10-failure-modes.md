# Stage 10 - Failure modes: no-show, injury, quit, failed review, gate rejection

Stage verdict: **Partially functional**.

Every failure is specific and non-destructive and none mints cash, but the departed-assignee no-show loop is unrecoverable from the roster record itself.

## Trace

| Failure | Outcome (source-verified) |
|---|---|
| Duty no_show / late | completion recorded, pay docked (full/half day), morale -5/-2, reliability -0.05/-0.02; retried next interval (workforce.ts:732-800). |
| Blocked assignee | `DUTY_UNAVAILABLE` notice + `no_show` completion (workforce.ts:689-720). |
| Chore no_show | pay 0, morale -3 (task-assignments.ts:1026-1040). |
| Injury | unavailable until recovered, wages payable, comp claim once (labor-system.ts:712-731, 948-1006). |
| Quit | `employed: false`, pay payable, duties remain for reassignment. |
| Missed check | visible as an overdue duty alert and a no_show completion. |
| Biosecurity breach | standstill/quarantine blocks sale outlets; disease penalties in the herd tick. |
| Sub-skill assignment | `SKILL_TOO_LOW` at `setWorkerSpecialty`; `OPERATOR_NOT_QUALIFIED` at chore binding. |
| Failed health review | Critical unreviewed ticket fails closed; hold reconciled (delegation.ts:455-520; labor.ts:404-428). |
| Overloaded muster | direct-chore cap prices overtime (`herdChoreOvertimeCostCents`, herd-work.ts:38-58, 126-205). |

## Findings

- **STK-03 (Medium)** - no cancel action; a fired assignee keeps no-showing invisibly (observation lists only employed hands, observe-views.ts:3934).
