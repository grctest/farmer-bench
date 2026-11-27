# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Partially functional.** Haul orders bind through `delegateWorkOrder`; `verifyTask` records haul review on the operator seam; farm-owned haul stays in worker channel.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools exposed |
| Reachable | PASS | manager authority |
| Executed | PASS | bind |
| Effective | PASS | haul review |
| Observable and recoverable | PASS | status |
| Settled and durable | PASS | rollback |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `delegateWorkOrder` | `engine/delegation.ts:590` | source-verified |
| `verifyTask` haul-order branch | `engine/delegation.ts:228-260` | source-verified |
| `FOREMAN_BLOCKED_OPERATIONS` excludes haul | `engine/delegation.ts:441` | source-verified |

## Full trace

- **Handler.** Rejected haul returns unchanged state. _[source-verified]_
- **Observation.** `get_delegation_status`. _[source-verified]_

## Consequence

No money mint on rejected haul; inventory unchanged.
