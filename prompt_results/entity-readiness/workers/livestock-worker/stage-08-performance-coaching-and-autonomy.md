# Stage 8 — Performance Performance Coaching And Autonomy

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | perf tools once |
| Reachable | PASS | owner policy reachable |
| Executed | PASS | tier persists |
| Effective | PASS | feeds seam/skill |
| Observable/recoverable | PASS | score observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `milker`/`stockperson` are specialties on `WORKER_SPECIALTIES` (minSkill 0.5), not roles | `src/farmbench/engine/workforce.ts:29-34` | source-verified |
| Hire/payroll/performance/workforce/delegation tools each once | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33; src/farmbench/tools/registry/delegation.ts:25` | source-verified |

## Full trace

- **Public tool + schema.** `coach_worker`,`warn_worker`,`set_autonomy_policy` (src/farmbench/tools/registry/labor-performance.ts). _[source-verified]_
- **Handler.** `workerPerformanceTier` (src/farmbench/engine/worker-performance.ts:41), `coachWorker`/`warnWorker` (src/farmbench/engine/worker-performance.ts:132,163). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Performance and autonomy persist for livestock hands; unprobed over a season.
