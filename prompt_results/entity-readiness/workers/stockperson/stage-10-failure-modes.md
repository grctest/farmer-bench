# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Verdict: Partially functional (source-only).**

Every listed failure has a specific, non-destructive code path: no-show and injury remove availability, quit lowers stamina and leaves duties re-assignable, gate rejections are typed and side-effect free, and an overloaded muster is capacity-gated. One exception is material: a Night duty prerequisite failure is silently converted into a completed duty (STK-04), and the Night duty cost bypass (STK-01) means a duty signal can succeed without its economic gate.

## Evidence matrix

| Failure | Gate / code | State effect | Recoverable | Evidence |
|---|---|---|---|---|
| No-show on a chore | `rollTaskAttendance` → `TASK_NO_SHOW`; `noShowProbFor` (`task-assignments.ts:434`) | no care, no pay for the chore, notice | reassign via `assign_task` | source-verified |
| No-show on a standing duty | `advanceStandingDuties` → `DUTY_NO_SHOW` | reliability −0.05, morale −5, unpaid day/half-day, completion `no_show`, `lastDone` not advanced | duty stays due; `runDutyRound`/re-roster | source-verified |
| Injury | `rollInjury` → `WORKER_INJURY`; `workerAvailable` | `injury` set (2/4 days), availability false; comp claim priced at Night | clears after `daysRemaining`; rest | source-verified |
| Quit | Night quit lottery → `WORKER_QUIT` | `employed=false`, accrued wages remain payable | re-hire/re-roster; duty stays in roster | source-verified |
| Failed critical review | `verifyTask` → `CRITICAL_TASK_REVIEW_FAILED` | `withheldPayCents` escrow, notice with `enabling_tool: verify_task` | owner re-review or foreman override; pay released | source-verified |
| Sub-skill assignment | `setWorkerSpecialty` → `SKILL_TOO_LOW` | no mutation | train to 0.5 then assign | source-verified |
| Sub-specialty on care/chore | `SPECIALTY_REQUIRED` / `OPERATOR_NOT_QUALIFIED` / `PRECONDITION_FAILED` + `manage_workforce` | no care, no supplies, no attendance | assign specialty then retry | source-verified |
| Overloaded muster | `herdWorkCompletionGate` → `CAPACITY_EXCEEDED` | no completion | wait for a phase with crew hours | source-verified |
| Over-phase direct chores | `recordDirectHerdChore` (`herd-work.ts:134`) → `CHORE_CAP_EXCEEDED` + overtime debit | first 8 chores free; 9th+ charges overtime | pay or stop | source-verified |
| Prerequisite fail on Night duty | `advanceStandingDuties` | `DUTY_UNAVAILABLE` notice, but **completion recorded `present` and `lastDone` advanced** — care never stamped | must wait interval; cannot be recovered immediately | source-verified — **STK-04** |
| Free Night duty | `advanceStandingDuties` | care task recorded with no cost post | no economic gate | source-verified — **STK-01** |
| `manage_herd_work` with no `operatorId` | `stockOperatorQualified` | passes for any caller, no worker hours charged | — | source-verified — **STK-03** |

## Crash / money-mint review

- No handler path found that throws on sub-skill, missing herd, missing worker, or exhausted cap; all return a typed code with the unchanged `state`.
- No cash mint found on rejection paths; the only economic defect is the missing **debit** on Night rounds (STK-01), not a phantom credit.
- `herdWorkCompletionGate` checks capacity before any cost posting; `postHerdWorkSessionCost` is once-keyed.

## Gaps recorded

- STK-04 (High), STK-01 (Critical), STK-03 (High), STK-02 (High).