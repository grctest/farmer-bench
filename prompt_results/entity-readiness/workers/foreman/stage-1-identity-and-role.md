# Stage 1 — Identity, role string and how the agent reaches the role

Scope: verify `foreman` is produced by real hire/promote handlers, is a distinct non-owner node, and has span 5. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Role string `foreman` | `WorkerRole` (`labour-management.ts:123-128`), `hire_worker` validRoles (`tools/registry/labor.ts:340-353`) | source-verified | direct hire produces role |
| Promotion path | `promote_worker` in `laborToolEntries` | source-verified | hired hand role mutation |
| Distinct node | `orgChart` (`delegation.ts:103`), `ORG_OWNER_ID` (`:30`) | source-verified | foreman separate under owner |
| Span bound | `FOREMAN_SPAN_OF_CONTROL = 5` (`:36`), `spanForManager` (`:84-85`) | source-verified | owner span 10 > foreman 5 |
| Live worker | `workerAvailable` (`labor.ts:418-425`) | source-verified | foreman is working capacity |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `hire_worker`, `promote_worker`, `get_org_chart` |
| Registration / availability | `laborToolEntries`, `delegationToolEntries`; names deduped `registry.ts:636-645` |
| Handler | inline handlers → `WorkerState` append/role update |
| Engine mutation | role persisted on employed worker |
| Scheduler/Night caller | `createLaborSystem` Night pass (`labor-system.ts:719`) |
| Persisted state / invariants | worker/labour seams; `assertStateInvariants` |
| Observation / alert | `get_org_chart` publishes nodes and reports |
| Ledger/NAV settlement | hiring cost posted through hire handler |
| Evidence class | source-verified (no runtime probe) |

## Findings

None stage-specific. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `hire_worker` with `role:'foreman'` adds one employed non-owner node with span 5.
- Negative: invalid role returns `VALIDATION_ERROR`; `workerId:'W-owner'` returns `WORKER_ID_RESERVED`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
