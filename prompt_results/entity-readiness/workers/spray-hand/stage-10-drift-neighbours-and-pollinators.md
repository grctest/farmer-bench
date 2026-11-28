# Stage 10 — Drift Neighbours And Pollinators

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | community tools once |
| Reachable | PASS | drift gates reachable |
| Executed | PASS | complaint persists |
| Effective | PARTIAL | notification partly advisory |
| Observable/recoverable | PASS | standing consequence observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `driftComplaintRisk`, `recordNeighbourComplaint`, `adjustNeighbourStanding` live | `src/farmbench/engine/community.ts:461,516,571` | source-verified |
| Label/PHI/REI/plant-back/buffer via spray-ticket terms and application-constraints | `src/farmbench/engine/spray-ticket-terms.ts; src/farmbench/engine/application-constraints.ts` | source-verified |

## Full trace

- **Engine mutation.** `driftComplaintRisk`/`recordNeighbourComplaint`/`adjustNeighbourStanding` (community.ts:461,516,571). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Drift reaches neighbour standing; some neighbour/pollinator coordination is advisory (SH-03).
