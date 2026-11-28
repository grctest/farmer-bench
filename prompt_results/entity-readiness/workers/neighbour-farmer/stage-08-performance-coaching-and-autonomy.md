# Stage 8 — Performance Coaching And Autonomy

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools once |
| Reachable | PASS | band reachable |
| Executed | PASS | good dealing raises standing |
| Effective | PARTIAL | repair path partly |
| Observable/recoverable | PASS | observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityStandingBand` maps standing to visible band | `src/farmbench/engine/community.ts:119` | source-verified |
| `communityTermsMultiplier` bounded formula published in `get_reputation` and used by `trade_with_neighbour` | `src/farmbench/engine/community.ts:137; src/farmbench/tools/registry/community.ts:322,751-858` | source-verified |
| `file_complaint`/`respond_to_complaint`/`donate`/lend-borrow tools expose specific codes | `src/farmbench/tools/registry/community.ts:1378,1521,214,1106,1315` | source-verified |

## Full trace

- **Observation.** `communityStandingBand`/`termsMultiplier` published (src/farmbench/tools/registry/community.ts:322). _[source-verified]_
- **Recovery.** `donate`/`respond_to_complaint` raise standing (src/farmbench/tools/registry/community.ts:214,1521). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Standing and next enabling action are visible; neglected relationships do not silently recover.
