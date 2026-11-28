# Stage 10 — Failure Failure Modes

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guard tools once |
| Reachable | PASS | reachable |
| Executed | PASS | specific codes |
| Effective | PARTIAL | no mint in source |
| Observable/recoverable | PASS | codes specific |
| Settled/durable | PASS | state intact |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Bedding staleness/neglect welfare via `daysSinceBedding`, `careStatus`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay` | `src/farmbench/engine/care.ts:219,274,326,337` | source-verified |
| `night_work` exposure adds +5/night chore; recovery −12 conditional | `src/farmbench/engine/labor-system.ts:109-110,1015-1035` | source-verified |
| `noShowProbFor`, `rollInjury`, `resignationRisk`, `moraleBand` live | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/labor-system.ts:184; src/farmbench/engine/crew-morale.ts:6,13` | source-verified |

## Full trace

- **Handler.** no-show (`src/farmbench/engine/task-assignments.ts:422`), injury (`src/farmbench/engine/labor-system.ts:184`), quit (`src/farmbench/engine/labor-system.ts:979`) and stale-bedding penalty (`src/farmbench/engine/care.ts:337`). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Guard paths coded; non-destructiveness not runtime-probed.
