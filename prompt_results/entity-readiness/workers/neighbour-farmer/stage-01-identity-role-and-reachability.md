# Stage 1 — Identity, role and reachability

**Stage verdict: Fully functional.** Both neighbour-hansen and npc-hansen load with exactly the advertised catalog values and are distinct entities; `get_community` exposes the neighbour.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | community tools |
| Reachable | PASS | phase reads |
| Executed | PASS | get_community |
| Effective | PASS | catalog values |
| Observable and recoverable | PASS | readouts |
| Settled and durable | PASS | catalog persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `neighbour-hansen` loaded once: farm, 160 acres, corn, 0.8 km north, standing 50, sensitive_crop false | `catalog/data/community/neighbours.json` | source-verified |
| `npc-hansen` distinct: 640 acres, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor, conservative | `catalog/data/competitors/competitors.json:6-16` | source-verified |
| `findNeighbour` unique | `engine/community.ts:222` | source-verified |
| `createNeighbourState` | `engine/community.ts:189` | source-verified |

## Full trace

- **Public tool + schema.** `get_community` / `get_reputation`. _[source-verified]_
- **Handler.** `loadCommunityCatalog` loads neighbours once. _[source-verified]_
- **Observation.** `get_community` lists standing/bands. _[source-verified]_

## Consequence

No conflation of relationship and NPC; both reachable.
