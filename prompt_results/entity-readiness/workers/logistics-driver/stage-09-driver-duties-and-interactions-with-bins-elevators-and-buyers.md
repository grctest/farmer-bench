# Stage 9 — Driver duties and interactions with bins, elevators and buyers

**Stage verdict: Partially functional.** Haul work moves grain through the sale path and freight/shrink settle there; observation reports CDL/exemption and queue readouts.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools exposed |
| Reachable | PASS | dest validation |
| Executed | PASS | sale path |
| Effective | PARTIAL | freight partial |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `buildSettlementTicket` | `engine/elevator.ts:871` | source-verified |
| Haul distance table | `engine/task-assignments.ts:260` | source-verified |

## Full trace

- **Handler.** `haulDistanceKmForDest` feeds exemption gate. _[source-verified]_

## Consequence

Economics settle on real delivered grain; queue timing is provisional.
