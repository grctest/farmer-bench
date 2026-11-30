# Stage 2 — Best/worst assignment and working conditions

Scope: verify allowlisted chores are assignable, spray/harvest blocked, and hours/fatigue still apply. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Allowlist | `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:428-438`), `foremanCanAssign` (`:441-443`) | source-verified | consumed by `assign_task` (`tools/registry/labor.ts:1164`), not scheduler (FOR-02) |
| Blocklist | `FOREMAN_BLOCKED_OPERATIONS` (`:446`), `foremanCanAssignOrder` (`:454`) | source-verified | enforced by `delegateWorkOrder` (`:622`) and scheduler (`:309`) |
| Rejection code | `FOREMAN_NOT_AUTHORISED` (`delegation.ts:304,622`) | source-verified | specific, non-destructive |
| Hours/fatigue | `updateWorkerDay` (`labor.ts:144-164`), `workerAvailable` (`:418`) | source-verified | foreman accrues like any hired hand |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `assign_task`, `delegate_work_order` |
| Registration / availability | labor/delegation registries, single entries |
| Handler | `tools/registry/labor.ts`, `tools/registry/delegation.ts` |
| Engine mutation | allowed chores persist as tasks; blocked operations refused before mutation |
| Scheduler/Night caller | Night task advance in `labor-system.ts` |
| Persisted state / invariants | task assignments and worker seams persist |
| Observation / alert | rejection names the blocked operation; reassignment recovers |
| Ledger/NAV settlement | chore hours feed `settleWorkerPay` at Night |
| Evidence class | source-verified (no runtime probe) |

## Findings

FOR-02 (Low, attribution drift). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `assign_task` with an allowed chore and foreman manager succeeds.
- Negative: spray/harvest delegation returns `FOREMAN_NOT_AUTHORISED` with unchanged work orders.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FOR-02`. No runtime provider or full suite was run.
