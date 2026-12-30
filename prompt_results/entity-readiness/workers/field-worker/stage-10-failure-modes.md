# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

## Scope

Verify `noShowProbFor` drives absence, `rollInjury` and `resignationRisk` remove
availability, queued work is recoverable. Check that a sub-skill assignment, a
vague-instruction overrun, a ramp capacity shortfall, a failed review and a fatigue cap each
reject specifically without minting cash or crashing the harness, and that a pending
`soil_test` is not lost when a worker quits.

## Evidence matrix

| Failure | Mechanism | Rejection / state | Evidence |
|---|---|---|---|
| no-show | `noShowProbFor` → `rollTaskAttendance`; `attendance === 'no_show'` → plan `effectiveHours 0`, `payCents 0`, `NO_SHOW` code | `NO_SHOW`, no pay/fatigue, morale −3 | source-verified |
| late arrival | `LATE_ARRIVAL_PROB`, `LATE_ARRIVAL_HOURS_LOSS = 0.25` | effective hours reduced | source-verified |
| sub-skill chore | `planChore` `OPERATOR_NOT_QUALIFIED` | non-destructive | source-verified |
| sub-skill work order | `operatorQualifiedForOperation` false → scheduler does not bind | order stays queued | source-verified |
| vague instruction / ramp hours | `effectiveHours` grows 1.5× / 1.25×; daily cap check rejects with `OPERATOR_EXHAUSTED` | state unchanged on rejection | source-verified |
| fatigue cap | `workerAvailable` (`fatigue < 90`), `assign_task` rejects `OPERATOR_EXHAUSTED` + `rest_worker` | pass | source-verified |
| injury | `rollInjury` writes `worker.injury`; `workerAvailable` false | queued work paused + resume path | source-verified |
| quit | `resignationRisk` + `morale <= 15` → `employed: false`; notice `WORKER_QUIT` | accrued wages remain payable | source-verified |
| failed review | `verifyTask` `reviewed_bad`; `advanceDelegationNight` fails critical unreviewed work; escrow withheld | `CRITICAL_TASK_REVIEW_FAILED` notice with `verify_task` | source-verified |
| pending soil test survives quit | results live on `field.soilTests`, not the worker | pass | source-verified |
| gate rejections don't mint | handlers return `{state}` unchanged before any `postLedgerEntry` | pass | source-verified |

## Trace

- **Exposed:** rejection codes are returned through the dispatcher; `tool-codes.ts`
  classifies them as agent input (`VALIDATION_ERROR`) rather than `HARNESS_ERROR`.
- **Executed:** every guard runs before mutation; the scheduler re-checks the bound hand
  each tick and pauses on exhaustion/injury.
- **Effective / recoverable:** `rest_worker`, `resume_work_order`, `verify_task` (release),
  `pay_payroll`, re-hire.
- **Observable:** notices (`WORKER_INJURY`, `WORKER_QUIT`, `WORKER_ILLNESS`,
  `CRITICAL_TASK_REVIEW_FAILED`) and readiness (`injury`, `illness`).

## Findings

- **FW-01** (High): `soil_test` exhaustion branch returns the wrong enabling tool.
- **FW-06** (Low): `set_worker_schedule` clears `timeOffDays` when only `shiftHours` is set,
  an unintended way to cancel approved leave.

## Verdict

**partial** (source-verified) — all failure classes are gated and non-destructive; two
recovery paths mislead.

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
