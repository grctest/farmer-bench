# Stage 5 — Task lifecycle

Tools: `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | orders 113, 116-119 in `tools/registry/delegation.ts` |
| Reachable | PASS | employed-worker availability |
| Executed | PASS (source) | `verifyTask` (`delegation.ts:226`), `reportTaskBlocker` (`:560`), `requestTaskClarification` (`:574`), `refuseTask` (`:591`), `reinstructTask` (`:609`) |
| Effective | PASS | Foreman override needs `autoVerify` + score ≥ `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`:41`, `:287-295`) |
| Observable | PASS | `MAX_TASK_MESSAGES = 8` bound (`:537`); `get_task_queue` |
| Settled/durable | PASS | terminal tasks `TASK_NOT_REVIEWABLE` (`:300-308`); withholding release reconciled (`assertWithholdingReconciled`, `:400`) |
| Repeatable/economical | PARTIAL | Status truncation (CRE-L1) |

## Trace
- Tool/schema: `taskId`/`task_id`, `outcome`, `reviewerId`/`reviewer_id`, `note`, `question`, `reason`, `instructionText`/`instruction`.
- Registration/availability: single entries; hidden until first hire.
- Handler: `verifyTask` enforces `TASK_NOT_REVIEWABLE`, `NOT_TASK_MANAGER`, `FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `MANAGER_EXHAUSTED`.
- Engine mutation: task status → `verified`; worker `reviewState`; withheld-pay release bounded by `task.hours * hourlyWageCents` (`:358-364`).
- Scheduler/Night caller: `advanceDelegationNight` fails closed on critical unreviewed work (`:441-463`).
- Persisted state/invariants: withholding reconciliation (`engine/labor.ts`).
- Observation/alert: `AUTONOMY_POLICY_BLOCKED` → `enablingTool: 'set_autonomy_policy'` (`registry/delegation.ts:106-108`).
- Ledger/NAV: wage hold release adjusts `wagesPayableCents` (`:390-395`).
- Evidence class: source-verified.
