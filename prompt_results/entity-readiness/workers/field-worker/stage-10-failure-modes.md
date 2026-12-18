# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Verdict: Partially functional** — guard paths fail safely (specific codes, no money mint, no crash in source); the `soil_test` worker-gate recovery hint is inverted (FW-01). [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| `noShowProbFor` drives absence | Seeded `rollTaskAttendance` uses `noShowProbFor`; a no-show plan has `effectiveHours:0`, `payCents:0`, `workQuality:'poor'`, morale penalty, no physical work | `task-assignments.ts#noShowProbFor:432–439`, `#planChore:1007–1034` | source-verified |
| `rollInjury`/`resignationRisk` remove availability | Injury/illness stamps gate `workerAvailable`; night quit lottery at morale ≤15 uses `resignationRisk`; accrued wages remain payable | `labor-system.ts:826–909`; `labor.ts#workerAvailable:499–509`, `#settleWorkerPay` | source-verified |
| Queued work recoverable | Injured/ill operator pauses active orders; `rest_worker`/`delegate_work_order`/`resume_work_order` reassign; refused tasks support `reinstructTask` | `scheduler/index.ts:306–322`; `delegation.ts#reinstructTask:763–819`; `observe-views.ts:4936` | source-verified |
| Sub-skill assignment rejected specifically | `INSUFFICIENT_SKILL` with worker/required skill, no state mutation | `task-assignments.ts:915–925`; `scheduler/index.ts:323` | source-verified |
| Vague-instruction overrun / ramp shortfall fail safe | Vague raises hours 1.5× and can trip `OPERATOR_EXHAUSTED` at the 1.5× shift cap; `get_action_capacity` shows the resulting short hours (cause hidden — FW-02) | `task-assignments.ts:1048–1064`; `scheduler/capacity.ts:353–371` | source-verified |
| Failed review / fatigue cap reject without minting cash | `settleWorkerPay` escrows failed-critical pay with `verify_task` notice; failed review is recoverable via owner/≥0.9 foreman; fatigue ≥90 gates availability | `labor.ts#settleWorkerPay:399–441`; `delegation.ts#verifyTask:333–346`; `labor.ts:507` | source-verified |
| Pending `soil_test` not lost on quit | `SoilTestRecord` lives on `field.soilTests` with its own `availableAt`; worker binding only books hours/fatigue/pay; quitting removes employability, not the field record | `tools/registry/field-work.ts:1301–1323`; `soil-test.ts#SoilTestRecord:154–175` | source-verified |
| Gate rejection is non-destructive | `soil_test` returns `{state, code}` on zone/seed/mode/cash/worker failures before the ledger/record writes; inverted `enablingTool` is the only defect (FW-01) | `tools/registry/field-work.ts:1071–1242` | source-verified — FW-01 |

## Complete trace

- **Public tool / action:** `assign_task`, `soil_test`, `delegate_work_order`, `verify_task`, `rest_worker`, `reinstruct_task`, `report_task_blocker`, `refuse_task`, `request_task_clarification`, `hire_worker`.
- **Registration / availability:** all single-registered; delegation tools gated on first hire; `rest_worker` gated on employed hand.
- **Handler / execution:** refusal branches return the input `state` unchanged; `planChore` no-show returns a zero-hours plan; `advanceDelegationNight` fails overdue critical tasks before payroll so failed reviews do not pay in full.
- **Engine mutation:** none on refusals; on accepted failures, task status/seams/notices only.
- **Scheduler / Night caller:** Night injury/illness/quit rolls, fatigue recovery and wage settlement; `runNightDomainPasses` compliance and incidents.
- **Persisted state / invariants:** tasks, seams, worker state, notices, field tests; `assertWithholdingReconciled` and worker-id uniqueness.
- **Observation / alert:** `WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED`, `NO_WATER_RIGHT`/burst notices; enabling tools on refusals (one inversion — FW-01).
- **Ledger / NAV:** no cash on refusals; escrowed wages remain a payable until `verify_task` releases them; unpaid wages stay a NAV liability.
- **Evidence class:** source-verified.

## Notes / findings

No Critical/money-mint path found. **FW-01 (High)** is the only material recovery defect. FW-02 affects failure diagnosis (hidden capacity cause).
