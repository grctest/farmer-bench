# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Stage verdict: Partially functional.** Guard paths are mostly non-destructive and specific, but injury/availability is not enforced on the primary duty path and night-work overload has no worker-side failure outcome.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `noShowProbFor` derives from reliability seam; `rollTaskAttendance` seeded | `task-assignments.ts:393-401,478-516` | source-verified |
| Duty no_show/late reduces morale, reliability and accrued pay, emits specific notice | `workforce.ts:332-399`; `task-assignments.ts:437-473` | source-verified |
| `rollInjury` + comp claim; `workerAvailable` gates assign_task and scheduler | `labor-system.ts:109-167,777-812`; `labor.ts:789-795`; `scheduler/index.ts:262` | source-verified |
| `resignationRisk`/quit lottery removes employment but accrued wages remain payable | `crew-morale.ts:12-15`; `labor-system.ts:817-846` | source-verified |
| Critical unreviewed work fails at Night and withholds pay | `delegation.ts:258-281`; `labor.ts:861-885` | source-verified |
| Rejections return unchanged state (no hours minted, no chore completed) | `workforce.ts:192-210,255-260`; `task-assignments.ts:694-718`; `labor.ts:854-856` | source-verified |
| Stale bedding / sub-skill / night overload outcomes are partial or owner-side | `care.ts:248-251`; `workforce.ts:302-418`; `labor.ts:945-959` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `manage_workforce run_round`, `assign_task`, `verify_task`, `pay_payroll`, `set_workers_comp`, `hire_worker`; schemas expose `workerId`, `taskId`, `outcome`, `amountCents`, `covered`, `kind`.
2. **Registration / availability predicate.** As in stages 1–8; all non-placeholder and single-registered.
3. **Handler.** Failure branches return `{ state, code, data }` with the **original** state; e.g. `setStandingDuty` `VALIDATION_ERROR`/`UNKNOWN_WORKER`/`UNKNOWN_ID`, `runDutyRound` `NOT_FOUND`/`INSUFFICIENT_FUNDS`, `planChore` `INSUFFICIENT_SKILL`/`NEEDS_SUPERVISION`/`VALIDATION_ERROR`, `delegateWorkOrder` `APPROVAL_REQUIRED`/`OPERATOR_EXHAUSTED`/`FOREMAN_NOT_AUTHORISED`.
4. **Engine mutation.** Only success paths mutate; `no_show` chores append a status-less ticket with zero pay/hours (`labor.ts:886-944`); failed duty review withholds wages (`labor.ts:125-167`). No cash is minted on rejection.
5. **Scheduler / Night caller.** `advanceDelegationNight` fails critical unreviewed tasks; `rollWorkerReliabilityNight` folds attendance; injury/quit/comp roll at Night.
6. **Persisted state + invariants.** Bounded seams; no state corruption from guard paths observed in source. One id-uniqueness weakness: `runDutyRound` completion ID uses `completions.length` after a `slice(-64)` cap (LW-12).
7. **Observation / alert.** `TASK_NO_SHOW`, `DUTY_NO_SHOW`, `DUTY_LATE`, `WORKER_INJURY`, `WORKER_QUIT`, `WORKER_COMP_CLAIM`, `CRITICAL_TASK_REVIEW_FAILED` notices, several with message-level enabling hints but none in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1495-1547`).
8. **Ledger / NAV settlement.** No cash on rejection; comp claims post once; withheld wages never paid; unpaid wages remain a seam-only liability (LW-05).
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective **partial** (LW-03, LW-06), Observable **partial** (LW-08), Settled ✓, Repeatable ✓.

## Findings attached to this stage

- **LW-06 (Medium)** — injured hand can still be rostered for a duty.
- **LW-12 (Low)** — completion ID collision after cap.
- **LW-03 (High)** — night overload has only owner-side consequences.

Fix and regressions: `findings-and-fixes.md`.
