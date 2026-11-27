# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** CDL, GVW and frost axle limits are enforced in the load path with specific codes; injuries gate availability via `workerAvailable`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools |
| Reachable | PASS | load gates |
| Executed | PASS | rollInjury |
| Effective | PASS | real codes |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | comp posted |
| Repeatable and economical | PASS | decrement |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| GVW and spring-frost axle limit enforced in load path | `engine/crop-haul.ts:95-120` | source-verified |
| `workerAvailable` excludes injury | `engine/labor.ts:270` | source-verified |

## Full trace

- **Handler.** `checkGrainTruckLoad` returns `GVW_BREACH`/`SPRING_FROST_AXLE_LIMIT`. _[source-verified]_

## Consequence

Violations reject the haul without minting freight revenue.
