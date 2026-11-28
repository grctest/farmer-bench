# Stage 11 — Combine Setup Header Scope And Harvest Losses

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | harvest tools once |
| Reachable | PASS | header state reachable |
| Executed | PASS | headerCoversCrop enforced |
| Effective | PASS | settings cause loss |
| Observable/recoverable | PASS | loss persisted on lot |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `headerCoversCrop` and combine setting windows consumed at execution | `src/farmbench/engine/machinery.ts:797; src/farmbench/tools/registry/field-work.ts:387` | source-verified |

## Full trace

- **Engine mutation.** `headerCoversCrop` (src/farmbench/engine/machinery.ts:797) and combine setting windows (field-work.ts:387). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Header scope and combine windows are consumed at execution with real harvest loss.
