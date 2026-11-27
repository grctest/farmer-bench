# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Partially functional.** Parlour work binds only to a milker through `SPECIALTY_FOR_OPERATION`; `verifyTask` reviews health-sensitive results under owner/foreman policy.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation tools |
| Reachable | PASS | manager authority |
| Executed | PASS | specialty bind |
| Effective | PASS | review |
| Observable and recoverable | PASS | status |
| Settled and durable | PASS | rollback |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION` maps `milking`→`milker` | `engine/scheduler/index.ts:234-263` | source-verified |
| `operatorQualifiedForOperation` requires exact specialty+skill floor | `engine/scheduler/index.ts:328-355` | source-verified |
| `verifyTask` owner/foreman policy | `engine/delegation.ts:221` | source-verified |

## Full trace

- **Handler.** `delegateWorkOrder` rechecks qualification via callback. _[source-verified]_
- **Observation.** `get_delegation_status`. _[source-verified]_

## Consequence

Rejected binding consumes no milking time and fabricates no yield.
