# Stage 10 — Failure modes

**Stage verdict: Partially functional.** CDL failure, overload, frost breach, empty fuel, queue timeout and failed review all reject specifically without losing inventory or minting cash.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guard codes |
| Reachable | PASS | guards first |
| Executed | PASS | rollback |
| Effective | PASS | no mint |
| Observable and recoverable | PASS | rejection codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `REGULATORY_BLOCK` | `engine/task-assignments.ts:302` | source-verified |
| `GVW_BREACH`/`SPRING_FROST_AXLE_LIMIT` | `engine/crop-haul.ts:95` | source-verified |

## Full trace

- **Handler.** Guards precede mutation. _[source-verified]_

## Consequence

Guard paths fail safely; no stage-specific defect.
