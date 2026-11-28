# Stage 9 — Stockperson Duties And Interactions With Herd And Diagnostics

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | herd/care tools once |
| Reachable | PASS | care gate reachable |
| Executed | PASS | care state changes |
| Effective | PARTIAL | diagnostics partly state-backed |
| Observable/recoverable | PARTIAL | care observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `CARE_TASKS`/`recordCareTask` persist chores; `daysSinceVet`/`daysSinceInspection`/`daysSinceShear` | `src/farmbench/engine/care.ts:19,231,236,262,368` | source-verified |
| `daysSinceBedding`, `careStatus`, `herdIsNeglected`, biosecurity via `pairedDisposalClear`/`recordDisposalCareTask` | `src/farmbench/engine/care.ts:219,274,326,561,583` | source-verified |

## Full trace

- **Engine mutation.** Care records and disposal clearance (src/farmbench/engine/care.ts:368,561,583). _[source-verified]_
- **Observation / alert.** `careStatus`/herd views; some diagnostics are reported rather than distinct persisted values (SP-02). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Chores/disposal/quarantine reach herd state; diagnostic fidelity is SP-02.
