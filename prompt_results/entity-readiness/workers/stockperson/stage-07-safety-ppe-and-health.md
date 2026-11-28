# Stage 7 — Safety Ppe And Health

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools once |
| Reachable | PASS | injured gated |
| Executed | PASS | rollInjury live |
| Effective | PARTIAL | biosecurity care gates real |
| Observable/recoverable | PASS | consequence observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `CARE_TASKS`/`recordCareTask` persist chores; `daysSinceVet`/`daysSinceInspection`/`daysSinceShear` | `src/farmbench/engine/care.ts:19,231,236,262,368` | source-verified |
| `daysSinceBedding`, `careStatus`, `herdIsNeglected`, biosecurity via `pairedDisposalClear`/`recordDisposalCareTask` | `src/farmbench/engine/care.ts:219,274,326,561,583` | source-verified |
| Fatigue/pay/injury on underlying worker | `src/farmbench/engine/labor.ts:112,169; src/farmbench/engine/labor-system.ts:184` | source-verified |
| `noShowProbFor`, `resignationRisk`, `moraleBand`, Night −12 conditional | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/crew-morale.ts:6,13; src/farmbench/engine/labor-system.ts:1015-1035` | source-verified |

## Full trace

- **Engine mutation.** `pairedDisposalClear`/`recordDisposalCareTask` (src/farmbench/engine/care.ts:561,583); `rollInjury` (src/farmbench/engine/labor-system.ts:184). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Biosecurity/disposal care paths are real; a breach produces care-record consequences.
