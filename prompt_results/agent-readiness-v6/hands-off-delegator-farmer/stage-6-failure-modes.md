# Stage 6 — Failure modes

Trace Night closure of overdue tasks, critical unreviewed failure, withheld
pay, notices and performance scoring, plus worker-unavailable recovery.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `rest_worker` (labor.ts:790), `delegate_work_order`, `assign_task`, `hire_worker`, `resolve_night_emergency` (labor.ts:1605). |
| Reachable | `rest_worker` requires an employed hand; recovery hires are ordinary labor tools. |
| Executed | `advanceDelegationNight` (delegation.ts:420) closes overdue tasks: critical unreviewed -> `failed`, auto-verified -> `verified`, else `done`. It runs before payroll in the labour Night passes (labor-system.ts:617-638). |
| Effective | Failed critical tasks drive `justFailedTaskIds` into the withholding path (`failedReviewWithholdingCents`, labor.ts:431) and a `calibration_check` verification record (delegation.ts:478-490). |
| Observable/recoverable | Notices and `get_task_queue`; `rest_worker` returns `enablingTool: delegate_work_order`; `assign_task` returns `enablingTool: rest_worker` when exhausted. |
| Settled/durable | Withheld pay is reconciled (`assertWithholdingReconciled`); auto-review records `reviewSource: 'auto'`. |
| Repeatable/economical | Re-hire and re-assign paths exist; urgency premium is a hiring-market concern (out of scope here). |

## Per-stage trace

- **Tool/schema:** `rest_worker {workerId}`; `hire_worker`; `assign_task`;
  `delegate_work_order`.
- **Handler:** `advanceDelegationNight`, `advanceStandingDuties`,
  `advanceWorkerPerformanceNight`, `resolveNightEmergency`.
- **Engine mutation:** task status; worker seam score/incident counts;
  `withheldPayCents`; `labourReserve.bondCents`.
- **Scheduler/Night caller:** `runNightDomainPasses`
  (labor-system.ts:487-525) calls `advanceDelegationNight`
  (495), `advanceWorkerPerformanceNight` (497) and
  `resolvePersistedNightEmergencies` (523).
- **Persisted state/invariants:** task assignments, worker seams,
  `labourReserve`, notices.
- **Observation/alert:** failure notice via `recordVerificationOutcome`;
  Night emergency notices `NIGHT_EMERGENCY_COVERED`/`_UNCOVERED`.
- **Ledger/NAV:** withheld and released wages flow through
  `wagesPayableCents`.
- **Source symbol:** `src/farmbench/engine/delegation.ts#advanceDelegationNight`,
  `src/farmbench/engine/labor-system.ts#createLaborSystem`,
  `#runNightDomainPasses`, `src/farmbench/engine/labor-management.ts#resolveNightEmergency`.
- **Evidence class:** source-verified.

## Notes

- Critical unreviewed work fails closed before payroll, as documented
  (labor-system.ts:617-618).
- Stale-reference check: the dated prompt note claims `resolveNightEmergency`
  "still has no Night caller". Current source **does** call it from
  `resolvePersistedNightEmergencies` (labor-system.ts:454), invoked at line
  523. The note is stale at this symbol (Low; documented in
  findings-and-fixes.md as D-06).
