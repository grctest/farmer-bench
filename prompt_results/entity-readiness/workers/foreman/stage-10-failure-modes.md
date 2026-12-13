# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

No-shows come from seeded reliability, injury and resignation remove the foreman from availability, overdue critical work fails closed, and every rejection path leaves state recoverable without minting cash or crashing.

## Evidence matrix

| Failure | Exact source symbol | Behaviour | Evidence |
|---|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:439-446`), `TASK_KIND_SPECS` | chore attendance roll; hours not booked on no-show (`tools/registry/labor.ts:1371`) | source-verified |
| Injury | `rollInjury` (`labor-system.ts:253-323`) | `workerAvailable` false; binding rejects | source-verified |
| Resignation | `resignationRisk` (`crew-morale.ts:13-16`) in the Night quit roll (`labor-system.ts:896-924`) | `resignedDay` set, wages payable retained | source-verified |
| Failed review | `advanceDelegationNight` (`delegation.ts:449-481`) | critical unreviewed → `failed`; pay withheld (`labor.ts:364-406`) | source-verified |
| Missing policy | `verifyTask` (`delegation.ts:331-347`) | `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` | source-verified |
| Full span | `assignReport` (`delegation.ts:200-206`) | `SPAN_EXCEEDED` | source-verified |
| Blocked op | `delegateWorkOrder` (`delegation.ts:722-724`) | `FOREMAN_NOT_AUTHORISED` | source-verified |
| Queue recoverable | `delegate_work_order` rebinds queued/proposed orders (`delegation.ts:705-743`) | owner can reassign | source-verified |
| No crash / no mint | all above return `{ok:false, code}` with unchanged state; payroll is the only cash path and is settled once | source-verified |

## Trace

- Public action: full foreman day.
- Handler/engine: labour, delegation.
- Scheduler/Night: labour Night pass.
- Persisted state/invariants: `WorkerState`, `taskAssignments`, `workerSeams`.
- Observation/alert: notices per failure code.
- Ledger/NAV: wages payable, withholding.
- Evidence: source-verified.

## Findings

- **FOR-05 (Low, shared with stage 5):** a failed-critical review by the task's own foreman without policy returns `NOT_TASK_MANAGER`, a misleading code.
- **FOR-03 (Low, shared with stage 7):** injury is only reachable through the private Night roll.

## Verdict

**Fully functional.** Guard paths fail safely and are recoverable.
