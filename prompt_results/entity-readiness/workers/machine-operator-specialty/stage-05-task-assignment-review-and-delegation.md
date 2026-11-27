# Stage 5 — Task assignment, review and delegation

**Stage verdict: Partially functional.** Work orders bind machine+operator through `SPECIALTY_FOR_OPERATION`; `verifyTask` reviews; rejected order rolls back fuel/hours.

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
| `SPECIALTY_FOR_OPERATION` maps till/plant/fertilize/harvest/haul/transport/roll/mulch/stone_pick/bale/forage/irrigate/construct→machine_operator | `engine/scheduler/index.ts:234-263` | source-verified |
| `operatorQualifiedForOperation` requires specialty + min skill 0.6 | `engine/scheduler/index.ts:328-355` | source-verified |
| `delegateWorkOrder` | `engine/delegation.ts:590` | source-verified |
| `reliabilityScoreFor` | `engine/task-assignments.ts:409` | source-verified |

## Full trace

- **Handler.** Failure returns unchanged state. _[source-verified]_

## Consequence

No phantom crop work or fuel debit on rejection.
