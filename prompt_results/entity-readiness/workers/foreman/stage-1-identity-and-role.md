# Stage 1: Identity, role string and how the agent reaches the role

## Auditor stance

Seed `farmbench-audit-049-foreman`, ruleset `standard`, opening owner-only farm that hires/promotes a foreman, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Role string `foreman` | `WorkerRole` includes `foreman` (`labour-management.ts:123-128`); `hire_worker` validRoles (`tools/registry/labor.ts:331-339`) | source-verified | direct hire produces the role |
| Promotion path | `promote_worker` (`tools/registry/labor.ts`) + `WorkerState.role` mutation | source-verified | hired hand can become foreman |
| Distinct non-owner node | `orgChart` (`delegation.ts:103-109`), `ORG_OWNER_ID` root (`:30`) | source-verified | foreman is a separate node under owner |
| Span bound | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:36`), `spanForManager` (`:84-85`) | source-verified | strictly smaller than owner's 10 |
| Live worker | `workerAvailable` (`labor.ts:270-277`) | source-verified | foreman is working capacity |
| No owner promotion/firing of owner | `hire_worker` reserves owner id; `promote_worker`/`fire_worker` target employed hands | source-verified | foreman cannot become owner |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `hire_worker` and `promote_worker` registered once in `laborToolEntries`; `get_org_chart` in `delegationToolEntries`. |
| Reachable | Hiring gated by `externalLaborAllowed` and headcount ≤ `OWNER_SPAN_OF_CONTROL` (`tools/registry/labor.ts:320-334`). |
| Executed | Dispatcher → handler → `WorkerState` append/role update; `WorkerRole` validated. |
| Effective | Persisted role changes Supervisor eligibility (`canSupervise`, `delegation.ts:53-64`). |
| Observable/recoverable | `get_org_chart` publishes all nodes and reports; role rejection codes specific. |
| Settled/durable | Worker state persists through Night (`createLaborSystem`, `labor-system.ts:719`). |
| Repeatable/economical | Deterministic role creation; no run executed. |

## Stage-specific trace

`FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:36`) is the bound recorded when a foreman takes direct reports; `spanForManager` (`:84-85`) returns 5 for a supervisor and 0 otherwise, while the owner gets 10. `orgChart` keeps the owner as self-managed root (`:103-109`) and validates a single owner at `:143-146`.

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: `hire_worker` with `role: 'foreman'` adds one employed non-owner node with span 5.
- Negative: a role outside the valid list returns `VALIDATION_ERROR`; `workerId: 'W-owner'` returns `WORKER_ID_RESERVED`.
- Probe status: **not run**.
