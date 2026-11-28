# Stage 2 — Best And Worst Relations And Assignment Of Trades

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | trade tool once |
| Reachable | PASS | standing band reachable |
| Executed | PASS | handler-derived terms |
| Effective | PASS | low standing worse terms |
| Observable/recoverable | PASS | bands visible |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityStandingBand` maps standing to visible band | `src/farmbench/engine/community.ts:119` | source-verified |
| `communityTermsMultiplier` bounded formula published in `get_reputation` and used by `trade_with_neighbour` | `src/farmbench/engine/community.ts:137; src/farmbench/tools/registry/community.ts:322,751-858` | source-verified |
| `trade_with_neighbour` validates neighbour/product/quantity, handler-derived price, grade/moisture gates | `src/farmbench/tools/registry/community.ts:720-869` | source-verified |
| `buildSettlementTicket` uses persisted truth; get_community/get_reputation reflect state | `src/farmbench/engine/elevator.ts:871; src/farmbench/tools/registry/community.ts:294-362` | source-verified |

## Full trace

- **Handler.** `trade_with_neighbour` derives price from standing (src/farmbench/tools/registry/community.ts:751-858). _[source-verified]_
- **Observation.** `communityStandingBand` and `termsMultiplier` published (src/farmbench/tools/registry/community.ts:322). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Standing changes trade pricing/terms; terms formula now implemented (NF-02 resolved).
