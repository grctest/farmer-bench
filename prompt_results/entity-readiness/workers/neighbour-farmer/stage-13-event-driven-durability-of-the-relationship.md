# Stage 13 — Event-driven durability of the relationship

**Stage verdict: Partially functional.** Complaints, trades, returns and donations mutate persisted neighbour state; distance/corn make Hansen spray-relevant; standing carries across the year boundary.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | event tools |
| Reachable | PASS | tick reads |
| Executed | PASS | handler |
| Effective | PARTIAL | observation partial |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | carryover |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `neighbour-hansen` loaded once: farm, 160 acres, corn, 0.8 km north, standing 50, sensitive_crop false | `catalog/data/community/neighbours.json` | source-verified |
| `npc-hansen` distinct: 640 acres, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor, conservative | `catalog/data/competitors/competitors.json:6-16` | source-verified |
| `runTick` | `engine/tick.ts:80` | source-verified |
| `adjustNeighbourStanding` bounded | `engine/community.ts:461` | source-verified |

## Full trace

- **Handler.** Events write `state.neighbours`. _[source-verified]_
- **Observation.** `get_community` reflects next tick. _[source-verified]_

## Consequence

Hansen is drift-relevant despite `sensitive_crop=false` (farm kind + 0.8 km proximity).
