# Stage 5 — Task assignment, supervision and span of control (owner)

Scope: verify owner supervision is never assignable, `OWNER_SPAN_OF_CONTROL = 10` binds reports, foreman span is strictly smaller, and full span rejects specifically. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner root unassignable | `orgChart` (`delegation.ts:103`), owner self-managed | source-verified | cannot become a direct report |
| Span bounds | `OWNER_SPAN_OF_CONTROL = 10` (`:33`), `FOREMAN_SPAN_OF_CONTROL = 5` (`:36`) | source-verified | owner > foreman |
| Full-span rejection | `hire_worker` headcount cap (`tools/registry/labor.ts:329-338`), `delegateWorkOrder` (`:590`) | source-verified | `HEADCOUNT_EXCEEDED` / span code |
| Review credit | `verifyTask` (`delegation.ts:221-324`) | source-verified | owner reopens failed critical work without reassignment |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_org_chart`, `assign_report`, `delegate_work_order`, `verify_task` |
| Registration / availability | `delegationToolEntries`, single entries |
| Handler | `tools/registry/delegation.ts` |
| Engine mutation | `verifyTask` stamps review and releases withheld pay via `settleWorkerPay` |
| Scheduler/Night caller | `advanceDelegationNight` in Night pass (`labor-system.ts:686`) |
| Persisted state / invariants | task review seams and worker seams persist |
| Observation / alert | `get_delegation_status`/`get_task_queue` publish span and review backlog |
| Ledger/NAV settlement | withheld pay released only through owner review path |
| Evidence class | source-verified (no runtime probe) |

## Findings

No stage-specific finding. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: owner with 9 reports accepts a 10th; owner `verify_task` clears a failed critical ticket.
- Negative: `assign_report` targeting `W-owner` is refused; an 11th report is refused.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
