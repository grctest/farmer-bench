# Stage 4 — Delegation

Tool: `delegate_work_order`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | order 120, `tools/registry/delegation.ts:274-326` |
| Reachable | PASS | requires `externalLaborAllowed(state)` and an employed worker (`:280-282`) |
| Executed | PASS (source) | `delegateWorkOrder` (`engine/delegation.ts:668`) |
| Effective | PASS | qualification gate via `operatorQualifiedForOperation` (`registry/delegation.ts:296-298`) |
| Observable | PASS | `WORK_ORDER_DELEGATED` notice (`delegation.ts:726-736`), operations log |
| Settled/durable | PASS | proposed→queued conversion (`:720`) |
| Repeatable/economical | PARTIAL | Crew economics unproven (CRE-01) |

## Trace
- Tool/schema: `workOrderId`/`work_order_id`, `workerId`/`worker_id`, `managerId`/`manager_id` aliases.
- Registration/availability: single entry; foreman must be a supervisor.
- Handler: `delegateWorkOrder` returns `MANAGER_NOT_FOREMAN`, `UNKNOWN_WORK_ORDER`, `WORK_ORDER_NOT_QUEUED`, `UNKNOWN_WORKER`, `OPERATOR_EXHAUSTED`, `FOREMAN_NOT_AUTHORISED`, `APPROVAL_REQUIRED`, `OPERATOR_NOT_QUALIFIED` (`delegation.ts:679-716`).
- Engine mutation: work order operatorId bound; status proposed→queued.
- Scheduler/Night caller: scheduler owns progress/fuel/wear; `advanceDelegationNight` closes overdue tasks (`delegation.ts:420`).
- Persisted state/invariants: work order seam + notice id via `uniqueNoticeId`.
- Observation/alert: `OPERATOR_EXHAUSTED` → `enablingTool: 'rest_worker'` (`registry/delegation.ts:317-318`); `rest_worker` exists (`registry/labor.ts:790`). CRE-02 recovery is present.
- Foreman restrictions: `FOREMAN_TASK_ALLOWLIST` (9 chores, `delegation.ts:506-516`) and `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` (`:524`).
- Ledger/NAV: `delegatedJobCostCents` feeds spend-authority check (`:707-709`).
- Evidence class: source-verified.
