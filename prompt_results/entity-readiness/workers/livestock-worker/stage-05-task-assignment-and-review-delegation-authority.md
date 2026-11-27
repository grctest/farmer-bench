# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Partially functional.** Chores bind and review through `delegateWorkOrder`/`verifyTask`; foreman allowlist permits `feeding_assist` but blocks health-sensitive chores by specialty gate.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools exposed |
| Reachable | PASS | manager authority |
| Executed | PASS | bind operator |
| Effective | PASS | review codes |
| Observable and recoverable | PASS | status |
| Settled and durable | PASS | rollback |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `FOREMAN_TASK_ALLOWLIST` includes `feeding_assist` | `src/farmbench/engine/delegation.ts:428` | source-verified |
| `verifyTask` requires owner for failed critical | `src/farmbench/engine/delegation.ts:270` | source-verified |
| `SPECIALTY_FOR_CARE_TASK` gates vaccinate/deworm/vet | `src/farmbench/engine/workforce.ts:105` | source-verified |

## Full trace

- **Public tool + schema.** `delegate_work_order`, `verify_task`. _[source-verified]_
- **Handler.** Rejects non-queued orders, exhausted workers, unauthorised foremen. _[source-verified]_
- **Engine mutation.** `workOrders[i].operatorId`; failure returns unchanged state. _[source-verified]_
- **Observation.** `get_task_queue` exposes blockers. _[source-verified]_

## Consequence

No stage-specific defect; rejected duty consumes no hours.
