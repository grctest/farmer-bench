# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Verdict:** Partially functional. Most failure modes produce specific non-destructive outcomes, but a failed health review strands wages with a misleading recovery hint, and a missing specialty is only penalized rather than rejected.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `assign_task`, `manage_workforce`, `verify_task`, `get_worker_performance` exposed | stages 2/4/5/8 | source-verified |
| Reachable | Pass | No-show/injury/quit hazards reachable from Night labour pass; gate rejections reachable at invoke boundary | `labor-system.ts:727-846`; `dispatcher.ts:798-1180` | source-verified |
| Executed | Pass | `rollTaskAttendance`, `rollInjury`, quit lottery, `TASK_NOT_REVIEWABLE`, `OPERATOR_NOT_QUALIFIED`, `INSUFFICIENT_FUNDS` all implemented | `task-assignments.ts:760-786`; `labor-system.ts:110-167,777-846`; `delegation.ts:203-210`; `routine-husbandry.ts:184-189` | source-verified |
| Effective | Partial | No-show/late reduce morale/reliability/pay, injury blocks binding, sub-skill blocks chore, overloaded muster fails closed; missing specialty does not block | `workforce.ts:332-398`; `delegation.ts:472`; `task-assignments.ts:709-739`; SP-02 | source-verified |
| Observable + recoverable | Fail | Failed critical review unrecoverable though `verify_task` advertised; no-show reassign path exists via re-`assign_task` | `labor.ts:156-165`; `delegation.ts:203-210`; SP-03 | source-verified |
| Settled + durable | Pass | No money minted: no-show pays 0, withholding escrowed, injury posts real claim, quit keeps accrued wages payable | `task-assignments.ts:768-786`; `labor.ts:133-153`; `labor-system.ts:921-963,837-845` | source-verified |
| Repeatable + economical | Partial | Guard paths fail safely in source; runtime repetition not probed | `dispatcher.ts:1137-1152` | source-verified |

## Full trace

**Public tool / action + exact schema.** `assign_task` (as stage 2), `manage_workforce(action='roster'|'run_round'|'specialty')`, `verify_task`, `get_worker_performance`, `manage_herd_work(action='drench')`.

**Registration / availability predicate.** As prior stages; duplicate names throw (`registry.ts:432-441`); dispatch boundary rejects malformed args, night mutations, unknown tools and 3-strike failures (`dispatcher.ts:1154-1179,1014-1035,937-964,1137-1152`).

**Handler.** No-show/injury/quit are engine-driven, not tool-driven; gate rejections come from handlers: `planChore` (`INSUFFICIENT_SKILL`, `NEEDS_SUPERVISION`, `VALIDATION_ERROR`, no-show plan with `payCents:0`), `setWorkerSpecialty` (`SKILL_TOO_LOW`), `runDutyRound` (`INSUFFICIENT_FUNDS`), `applyRoutineProcedure` (`OPERATOR_NOT_QUALIFIED`, `SKILL_TOO_LOW`, `INSUFFICIENT_FUNDS`), `verifyTask` (`TASK_NOT_REVIEWABLE`, `MANAGER_NOT_FOREMAN`, `NOT_TASK_MANAGER`), `delegateWorkOrder` (`APPROVAL_REQUIRED`, `OPERATOR_EXHAUSTED`, `OPERATOR_NOT_QUALIFIED`).

**Engine mutation.** No-show: `advanceStandingDuties` emits `DUTY_NO_SHOW`, reduces morale by 5, reliability by 0.05, subtracts day pay (`workforce.ts:332-399`); `assign_task` emits `TASK_NO_SHOW` with `payCents:0, effectiveHours:0, fatigueGain:0` (`task-assignments.ts:768-786`). Injury: `rollInjury` sets `WorkerInjuryState`, comp claim posts (`labor-system.ts:777-812,921-963`). Quit: `employed=false`, `resignedDay/YearIndex` set, accrued wages remain payable (`:832-845`). Failed review: `advanceDelegationNight` marks critical unreviewed task `failed` (`delegation.ts:258-280`), `failedReviewWithholdingCents` computes hold (`labor.ts:169-188`), `settleWorkerPay` escrows and emits notice (`:125-167`). Biosecurity breach: `disposalCompoundCharge` compounds nightly (`livestock-husbandry.ts:1240`), quarantine blocks sale (`livestock-sale-gate.ts:281`).

**Scheduler/Night caller.** All in `createLaborSystem`/`runNightDomainPasses` (`labor-system.ts:623,583-613,1070`) and `advanceDelegationNight` (`:678`).

**Persisted state + invariants.** Worker injury/resignation, seam reliability/warnings, task status/reviewState, incomplete duty completions all persisted; invariants validate task lifecycle and worker seam bounds (`state/invariants-extra.ts:483,1103`).

**Observation / alert.** `TASK_NO_SHOW`, `DUTY_NO_SHOW`, `DUTY_LATE`, `WORKER_INJURY`, `WORKER_QUIT`, `WORKER_COMP_CLAIM`, `CRITICAL_TASK_REVIEW_FAILED`, `crew:review_backlog` notices/alerts. `get_worker_performance` publishes failed task ids and `enablingTool: 'verify_task'` (SP-03).

**Ledger / NAV settlement.** No-show reduces accrued pay rather than minting cash; failed-review withholding is escrowed, never credited; comp claims and premiums debit `insurance` and credit `cash`; herd-health degradation from missed checks lowers `livestockNavValueCents` (`zone-observability.ts:304`).

**Exact source symbols.** `task-assignments.ts#rollTaskAttendance`, `#noShowProbFor:394`, `#planChore:673`; `workforce.ts#advanceStandingDuties:302`; `labor-system.ts#rollInjury:110`, `#createLaborSystem:623`; `labor.ts#settleWorkerPay:125`, `#failedReviewWithholdingCents:169`; `delegation.ts#advanceDelegationNight:237`, `#verifyTask:191`; `routine-husbandry.ts#applyRoutineProcedure:164`; `livestock-sale-gate.ts:281`.

**Evidence class.** **source-verified**; no fixed-seed runtime probe, so realized failure frequencies and harness stability are not claimed.

## Findings

`SP-02` (High), `SP-03` (High). See [findings-and-fixes.md](findings-and-fixes.md).
