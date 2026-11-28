# Stage 8 — Performance Coaching And Autonomy

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | perf tools once |
| Reachable | PASS | owner policy |
| Executed | PASS | tier persists |
| Effective | PASS | feeds skill/quality |
| Observable/recoverable | PASS | score observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Performance/coaching/autonomy tools once | `src/farmbench/tools/registry/labor-performance.ts:23,51,69,111` | source-verified |

## Full trace

- **Public tool + schema.** `coach_worker`/`warn_worker`/`set_autonomy_policy` (src/farmbench/tools/registry/labor-performance.ts). _[source-verified]_
- **Handler.** `workerPerformanceTier` (src/farmbench/engine/worker-performance.ts:41). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Performance and autonomy persist; unprobed over a season.
