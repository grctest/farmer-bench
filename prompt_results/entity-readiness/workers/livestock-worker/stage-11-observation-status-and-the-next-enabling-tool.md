# Stage 11 — Observation Observation Status And The Next Enabling Tool

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools once |
| Reachable | PASS | reachable |
| Executed | PASS | buildObservation runs |
| Effective | PARTIAL | some care notices not consolidated |
| Observable/recoverable | PASS | crew ramp surfaced |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Bedding staleness/neglect welfare via `daysSinceBedding`, `careStatus`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay` | `src/farmbench/engine/care.ts:219,274,326,337` | source-verified |
| Hire/payroll/performance/workforce/delegation tools each once | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33; src/farmbench/tools/registry/delegation.ts:25` | source-verified |

## Full trace

- **Observation / alert.** `careStatus` (src/farmbench/engine/care.ts:274), crew ramp projection (src/farmbench/engine/observe-alerts.ts:2201). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Duty/bedding/crew state mostly observable; a consolidated parlour/crew view for missed chores is not present.
