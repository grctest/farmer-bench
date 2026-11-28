# Stage 11 — Observation Status And The Next Enabling Tool

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `get_observation` once |
| Reachable | PASS | reads reachable |
| Executed | PASS | buildObservation runs |
| Effective | PARTIAL | pending soil test not surfaced |
| Observable/recoverable | PASS | crew ramp now surfaced |
| Settled/durable | PASS | state persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Observation exposes `readiness.crew[].rampDaysRemaining` via `crewPayRampProjection`; soil reads filter to available | `src/farmbench/engine/observe-alerts.ts:2201-2212; src/farmbench/engine/observe.ts:2694-2702; src/farmbench/tools/registry/observe.ts:718` | source-verified |
| One registry entry per hire/payroll/performance/workforce tool | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33` | source-verified |

## Full trace

- **Public tool + schema.** `get_observation` (src/farmbench/tools/registry/observe.ts). _[source-verified]_
- **Observation / alert.** `readiness.crew[].rampDaysRemaining` now published (src/farmbench/engine/observe-alerts.ts:2201-2212; src/farmbench/engine/observe.ts:2694-2702) — prior ramp-day gap fixed; available soil tests filtered by `soilTestResultAvailable` (src/farmbench/tools/registry/observe.ts:718). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Ramp day is now observable (recently fixed); pending soil-test latency remains a read-gate without a distinct pending field (FW-06).
