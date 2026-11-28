# Stage 9 — Label Phi Rei Plant Back And Buffer Gates

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | spray tools once |
| Reachable | PASS | label state reachable |
| Executed | PASS | gates enforced at execution |
| Effective | PASS | specific codes |
| Observable/recoverable | PASS | published in observation |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Label/PHI/REI/plant-back/buffer via spray-ticket terms and application-constraints | `src/farmbench/engine/spray-ticket-terms.ts; src/farmbench/engine/application-constraints.ts` | source-verified |

## Full trace

- **Engine mutation.** `spray-ticket-terms.ts`/`application-constraints.ts` enforce label rate, PHI/REI/plant-back and buffers. _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Label/PHI/REI/plant-back/buffer gates are consumed at execution, not advisory text.
