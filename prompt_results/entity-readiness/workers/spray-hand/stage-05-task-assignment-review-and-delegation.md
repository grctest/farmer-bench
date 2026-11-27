# Stage 5 — Task assignment, review and delegation

**Stage verdict: Partially functional.** Spray work binds through `TASK_KIND_SPECS`/`SPECIALTY_FOR_OPERATION` and rechecks qualification; foreman is blocked from spray by `FOREMAN_BLOCKED_OPERATIONS`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation tools |
| Reachable | PASS | manager authority |
| Executed | PASS | cert recheck |
| Effective | PASS | review |
| Observable and recoverable | PASS | status |
| Settled and durable | PASS | rollback |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` and spray branch | `engine/scheduler/index.ts:178,184,338,372` | source-verified |
| Earned certs can substitute for the seam specialty | `engine/scheduler/index.ts:332-340` | source-verified |
| `TASK_KIND_SPECS.spray` requires both certs | `engine/task-assignments.ts:103-110` | source-verified |
| `FOREMAN_BLOCKED_OPERATIONS` includes spray | `engine/delegation.ts:441` | source-verified |
| `noShowProbFor`/`reliabilityScoreFor` | `engine/task-assignments.ts:409,422` | source-verified |

## Full trace

- **Handler.** Rejected spray order consumes no chemicals. _[source-verified]_

## Consequence

Review/rejection rolls back without minting crop quality.
