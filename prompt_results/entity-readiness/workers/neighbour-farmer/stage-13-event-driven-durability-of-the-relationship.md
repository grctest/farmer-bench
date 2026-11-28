# Stage 13 — Event Driven Durability Of The Relationship

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools once |
| Reachable | PASS | events reachable |
| Executed | PASS | events mutate state |
| Effective | PARTIAL | year carryover partly |
| Observable/recoverable | PASS | observable next tick |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `neighbour-hansen` catalog: kind farm, 160 ac, corn, 0.8 km north, standing 50, sensitive_crop=false | `src/farmbench/catalog/data/community/neighbours.json:3-14` | source-verified |
| `loadCommunityCatalog`/`findNeighbour`/`createNeighbourState` unique resolve | `src/farmbench/catalog/community.ts; src/farmbench/engine/community.ts:189,222` | source-verified |
| `adjustNeighbourStanding` bounded/persisted, `recordNeighbourComplaint`, `driftComplaintRisk` | `src/farmbench/engine/community.ts:461,516,571` | source-verified |
| Neighbour state/inventory/receivables survive tick and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Engine mutation.** Complaint/trade/donation/return mutate persisted neighbour state and reputation mirror (src/farmbench/tools/registry/community.ts:96-123). _[source-verified]_
- **Observation.** `get_community`/`get_reputation` reflect next tick. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Events mutate persisted state; 0.8 km/corn adjacency is real; year-boundary durability unprobed (NF-04).
