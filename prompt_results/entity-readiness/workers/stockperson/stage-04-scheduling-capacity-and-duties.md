# Stage 4 — Scheduling Capacity And Duties

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools once |
| Reachable | PASS | duties reachable |
| Executed | PASS | hours budgeted |
| Effective | PARTIAL | night-work Night debit |
| Observable/recoverable | PASS | duties observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `CARE_TASKS`/`recordCareTask` persist chores; `daysSinceVet`/`daysSinceInspection`/`daysSinceShear` | `src/farmbench/engine/care.ts:19,231,236,262,368` | source-verified |
| `daysSinceBedding`, `careStatus`, `herdIsNeglected`, biosecurity via `pairedDisposalClear`/`recordDisposalCareTask` | `src/farmbench/engine/care.ts:219,274,326,561,583` | source-verified |
| `noShowProbFor`, `resignationRisk`, `moraleBand`, Night −12 conditional | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/crew-morale.ts:6,13; src/farmbench/engine/labor-system.ts:1015-1035` | source-verified |

## Full trace

- **Engine mutation.** `setStandingDuty` (src/farmbench/engine/workforce.ts:296); `careStatus`, `daysSinceInspection` (src/farmbench/engine/care.ts:274,236). _[source-verified]_
- **Night caller.** Night exposure +5/recovery −12 (src/farmbench/engine/labor-system.ts:1015+). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Duties persist and budget hours; biosecurity/movement checks are care records (SP-02).
