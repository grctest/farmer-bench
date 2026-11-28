# Stage 10 — Failure Modes

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guards once |
| Reachable | PASS | reachable |
| Executed | PASS | specific codes |
| Effective | PARTIAL | no mint in source |
| Observable/recoverable | PASS | codes specific |
| Settled/durable | PASS | state intact |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `daysSinceBedding`, `careStatus`, `herdIsNeglected`, biosecurity via `pairedDisposalClear`/`recordDisposalCareTask` | `src/farmbench/engine/care.ts:219,274,326,561,583` | source-verified |
| `noShowProbFor`, `resignationRisk`, `moraleBand`, Night −12 conditional | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/crew-morale.ts:6,13; src/farmbench/engine/labor-system.ts:1015-1035` | source-verified |

## Full trace

- **Handler.** No-show (`src/farmbench/engine/task-assignments.ts:422`), injury, quit, care-specialty rejection, `herdIsNeglected` (src/farmbench/engine/care.ts:326). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Guard paths coded; non-destructiveness unprobed.
