# Stage 3 — Standing As The Gating Credential And Reputation

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | reputation tools once |
| Reachable | PASS | keys reachable |
| Executed | PASS | bounded delta persisted |
| Effective | PASS | dynamic neighbour keys |
| Observable/recoverable | PASS | changes observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityStandingBand` maps standing to visible band | `src/farmbench/engine/community.ts:119` | source-verified |
| `communityTermsMultiplier` bounded formula published in `get_reputation` and used by `trade_with_neighbour` | `src/farmbench/engine/community.ts:137; src/farmbench/tools/registry/community.ts:322,751-858` | source-verified |
| `adjustNeighbourStanding` bounded/persisted, `recordNeighbourComplaint`, `driftComplaintRisk` | `src/farmbench/engine/community.ts:461,516,571` | source-verified |
| `buildSettlementTicket` uses persisted truth; get_community/get_reputation reflect state | `src/farmbench/engine/elevator.ts:871; src/farmbench/tools/registry/community.ts:294-362` | source-verified |

## Full trace

- **Handler.** `adjustNeighbourStanding` bounded (src/farmbench/engine/community.ts:461); mirror into reputation (`src/farmbench/tools/registry/community.ts:96-123`). _[source-verified]_
- **Observation.** `get_reputation` reflects standing/band/terms (src/farmbench/tools/registry/community.ts:318-323). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Standing is the sole working credential; no friendship/hidden credential (NF-03 nuance).
