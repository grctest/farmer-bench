# Stage 4 - Delegation

Goal: delegate a work order to a qualified, rested hand under the owner or a foreman; proposed->queued conversion; approval, allowlist, no foreman re-delegation of spray/harvest, reassignment notices, scheduler-owned progress, and a non-dead-end `OPERATOR_EXHAUSTED` hint.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `delegate_work_order` in `delegationToolEntries` | committed-artifact |
| Reachable | pass | queued/proposed order + employed hand; foreman needs `canSupervise` | source-verified (`delegation.ts:834-843`) |
| Executed | pass | `delegateWorkOrder` writes `operatorId`, queues a proposal, appends a `WORK_ORDER_DELEGATED` notice and an operations-log row | source-verified |
| Effective | **partial** | `canSupervise(managerId)` is checked, but the target worker is not required to report to that manager - any foreman can delegate to any employed hand | source-verified (`src/farmbench/engine/delegation.ts:823-866`) |
| Observable / recoverable | pass | `WORK_ORDER_REASSIGNED`, `APPROVAL_REQUIRED`, `FOREMAN_NOT_AUTHORISED`; `OPERATOR_EXHAUSTED` carries `rest_worker` for hired hands (resolved CRE-02) | committed-artifact |
| Settled / durable | pass | scheduler owns progress/fuel/wear; delegation record idempotent by task id and capped at 400 | committed-artifact |

## Trace

- Tool: `delegate_work_order`.
- Owner symbol: `src/farmbench/engine/delegation.ts#delegateWorkOrder` (823).
- Gates: `canSupervise`, `foremanCanAssignOrder` (FOREMAN_TASK_ALLOWLIST at 660), `withinSpendAuthority` for manager and worker, optional `isQualified`.
- Persisted state: `workOrders[].operatorId`, operations log.
- Observation: `WORK_ORDER_DELEGATED`, `WORK_ORDER_REASSIGNED`.
- Ledger/NAV: delegated job cash cost.

## Findings

- **CRE-02 (Medium)** a foreman can delegate to any hand, not only a direct report. See `findings-and-fixes.md`.
