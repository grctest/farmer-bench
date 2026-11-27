# Stage 10 — Interaction with the elevator, buyer and co-op

**Stage verdict: Partially functional.** NPC competes in the same grain channels and `buildSettlementTicket` is shared; grade/dockage/moisture gates apply through the normal sale path.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | market tools |
| Reachable | PASS | channel gates |
| Executed | PASS | handler |
| Effective | PARTIAL | contested slots partial |
| Observable and recoverable | PARTIAL | observations partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `npc-hansen` distinct: 640 acres, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor, conservative | `catalog/data/competitors/competitors.json:6-16` | source-verified |
| `buildSettlementTicket` real | `engine/elevator.ts:871` | source-verified |

## Full trace

- **Handler.** Sale path enforces grade gates. _[source-verified]_

## Consequence

Neighbour does not bypass grade/dockage/moisture gates.
