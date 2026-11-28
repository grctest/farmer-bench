# Stage 8 — Performance Coaching And Autonomy

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `coach_worker`/`warn_worker`/`set_autonomy_policy` once (src/farmbench/tools/registry/labor-performance.ts) |
| Reachable | PASS | owner policy reachable |
| Executed | PASS | tier persists |
| Effective | PASS | performance feeds seam/skill |
| Observable/recoverable | PASS | score observable |
| Settled/durable | PASS | state persists |
| Repeatable/economical | PARTIAL | unprobed season |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `field` role string accepted; band 1500–2600¢ distinct from machinery 1800–3200, livestock 1600–2800, logistics 1700–3000 | `src/farmbench/catalog/data/labour/labour.json:3-24` | source-verified |
| One registry entry per hire/payroll/performance/workforce tool | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `coach_worker`,`warn_worker`,`set_autonomy_policy`,`get_worker_performance` (src/farmbench/tools/registry/labor-performance.ts:23,51,69,111). _[source-verified]_
- **Handler.** `workerPerformanceTier` (src/farmbench/engine/worker-performance.ts:41), `coachWorker`/`warnWorker` (src/farmbench/engine/worker-performance.ts:132,163). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Performance, coaching and autonomy persist for field hands; full-season behavior is not runtime-probed.
