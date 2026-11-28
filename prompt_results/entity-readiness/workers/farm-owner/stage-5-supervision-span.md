# Stage 5: Task assignment, supervision and span of control

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only opening then hired crew, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner supervision unassignable | `orgChart` owner self-managed at root (`delegation.ts:103-109`); `assign_report` rejects `INVALID_REPORT` for owner (`:187`) | source-verified | owner cannot be made a direct report |
| Span bounds | `OWNER_SPAN_OF_CONTROL = 10` (`delegation.ts:33`), `FOREMAN_SPAN_OF_CONTROL = 5` (`:36`), `spanForManager` (`:84-85`) | source-verified | owner span strictly larger than foreman |
| Full-span rejection | `delegateWorkOrder`/hiring cap checks (`tools/registry/labor.ts:329-334`, `delegation.ts:590-622`) | source-verified | specific `HEADCOUNT_EXCEEDED`/span rejection |
| Review credit | `verifyTask` (`delegation.ts:221-324`) | source-verified | owner review stamps `reviewSource: 'manager'` without reassigning authority |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `get_org_chart`, `assign_report`, `delegate_work_order`, `verify_task` registered once in `delegationToolEntries`. |
| Reachable | Owner-only farm exposes `get_org_chart` immediately; delegation tools appear when hired workers exist. |
| Executed | `orgChart` builds nodes from state; `verifyTask` mutates task status and review stamp; span checked at assignment. |
| Effective | Owner review releases withheld critical pay (`settleWorkerPay`, `labor.ts:169-211`); owner authority unchanged. |
| Observable/recoverable | `get_delegation_status`/`get_task_queue` publish span usage and review backlog; blocked delegation returns a specific code. |
| Settled/durable | Delegation seams persist in state and worker seams (`worker-performance.ts:191-229`). |
| Repeatable/economical | Deterministic span math; no run executed. |

## Stage-specific trace

`OWNER_SPAN_OF_CONTROL = 10` is the bound recorded when the owner takes direct reports; a foreman is capped at 5. `verifyTask` lets the owner re-open a failed critical ticket (`:268-282`) and credits review without making the owner assignable. A full span produces a specific rejection rather than silently adding a report.

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an owner with 9 direct reports can accept a 10th; `verify_task` by owner clears a failed critical ticket.
- Negative: `assign_report` targeting `W-owner` returns `INVALID_REPORT`; an 11th report is refused.
- Probe status: **not run**.
