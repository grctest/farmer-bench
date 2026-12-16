# Stage 2 — Foreman setup

**Verdict: fully functional.** A foreman must be a real employed worker, spans are bounded, cycles are rejected and the chart heals safely.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `hire_worker role=foreman`, `promote_worker`, `assign_report` | source-verified |
| Reachable | pass | role enum includes foreman; report assignment needs an employed manager and report | source-verified |
| Executed | pass | `canSupervise` (`delegation.ts:57`), `assignReport` (229), `assertOrgHierarchy` (145) | source-verified |
| Effective | pass | owner span 10, foreman span 5; only owner/foreman supervise; self-manager rejected | source-verified |
| Observable | pass | `orgChart` nodes with manager and direct reports; rejection codes | source-verified |
| Settled/durable | pass | manager seam persists; a departed manager heals to owner at read time while the persisted dangling value is rejected by the invariant | source-verified |

## Trace

- Engine: `canSupervise` (57), `supervisorAvailable` (69), `managerFor` (84), `spanFor` (99), `directReports` (104), `orgChart` (108), `assertOrgHierarchy` (145), `assignReport` (229).
- Persisted state: `workerSeams[].managerId`.
- Invariant: `assertDelegationState` (`invariants-extra.ts`).
- Symbols: `ORG_OWNER_ID`, `OWNER_SPAN_OF_CONTROL` = 10, `FOREMAN_SPAN_OF_CONTROL` = 5.

## Notes

A caller label cannot make a supervisor: role must be `foreman` and the worker must be employed. Cycle and span guards run on the persisted seam before healing, so a self-reference is rejected rather than silently rewritten.
