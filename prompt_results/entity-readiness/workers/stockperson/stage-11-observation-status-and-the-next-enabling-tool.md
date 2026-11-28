# Stage 11 — Observation Status And The Next Enabling Tool

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | read tools once |
| Reachable | PASS | reachable |
| Executed | PASS | buildObservation runs |
| Effective | PARTIAL | diagnostics partly reported |
| Observable/recoverable | PASS | crew ramp surfaced |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `CARE_TASKS`/`recordCareTask` persist chores; `daysSinceVet`/`daysSinceInspection`/`daysSinceShear` | `src/farmbench/engine/care.ts:19,231,236,262,368` | source-verified |
| `daysSinceBedding`, `careStatus`, `herdIsNeglected`, biosecurity via `pairedDisposalClear`/`recordDisposalCareTask` | `src/farmbench/engine/care.ts:219,274,326,561,583` | source-verified |

## Full trace

- **Observation / alert.** `careStatus` (src/farmbench/engine/care.ts:274), crew ramp (`src/farmbench/engine/observe-alerts.ts:2201`). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Care/biosecurity state mostly observable; diagnostic fidelity SP-02.
