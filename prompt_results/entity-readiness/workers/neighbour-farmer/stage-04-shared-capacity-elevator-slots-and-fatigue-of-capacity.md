# Stage 4 — Shared capacity, elevator slots and fatigue of capacity

**Stage verdict: Partially functional.** NPC 35% contractor capacity and 6 machines are catalog values; `buildSettlementTicket` uses persisted truth, but contested elevator slot scheduling is provisional.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | elevator tools |
| Reachable | PASS | catalog capacity |
| Executed | PASS | booking |
| Effective | PARTIAL | contested slots partial |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `npc-hansen` distinct: 640 acres, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor, conservative | `catalog/data/competitors/competitors.json:6-16` | source-verified |
| `buildSettlementTicket` real | `engine/elevator.ts:871` | source-verified |

## Full trace

- **Public tool + schema.** Elevator/market tools. _[source-verified]_
- **Handler.** `buildSettlementTicket` uses persisted bookings. _[source-verified]_

## Consequence

Capacity limits real; slot contention is not a fully modelled contest.
