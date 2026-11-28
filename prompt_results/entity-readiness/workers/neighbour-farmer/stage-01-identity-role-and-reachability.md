# Stage 1 — Identity Role And Reachability

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | community tools once |
| Reachable | PASS | catalog reachable |
| Executed | PASS | unique resolve |
| Effective | PASS | standings initialized |
| Observable/recoverable | PASS | both entities exposed |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `neighbour-hansen` catalog: kind farm, 160 ac, corn, 0.8 km north, standing 50, sensitive_crop=false | `src/farmbench/catalog/data/community/neighbours.json:3-14` | source-verified |
| `npc-hansen`: 640 ac, NAV 420000000¢, corn/soybean/winter_wheat, 3 crew, 6 machines, 35% contractor, conservative | `src/farmbench/catalog/data/competitors/competitors.json:4-15` | source-verified |
| `loadCommunityCatalog`/`findNeighbour`/`createNeighbourState` unique resolve | `src/farmbench/catalog/community.ts; src/farmbench/engine/community.ts:189,222` | source-verified |
| `buildSettlementTicket` uses persisted truth; get_community/get_reputation reflect state | `src/farmbench/engine/elevator.ts:871; src/farmbench/tools/registry/community.ts:294-362` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Engine mutation.** `loadCommunityCatalog` loads Hansen once; `findNeighbour` unique (src/farmbench/engine/community.ts:222). _[source-verified]_
- **Observation.** `get_community`/`get_reputation` expose both (src/farmbench/tools/registry/community.ts:294-362). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Neighbour relationship and NPC farm are distinct and reachable; no hidden prerequisites.
