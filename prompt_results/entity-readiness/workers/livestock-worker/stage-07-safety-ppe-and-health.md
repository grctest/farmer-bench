# Stage 7 — Safety Safety Ppe And Health

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools once |
| Reachable | PASS | injured gated |
| Executed | PASS | rollInjury live |
| Effective | PARTIAL | biosecurity via care tasks, no PPE consumer |
| Observable/recoverable | PASS | injury notice |
| Settled/durable | PASS | state persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `night_work` exposure adds +5/night chore; recovery −12 conditional | `src/farmbench/engine/labor-system.ts:109-110,1015-1035` | source-verified |
| `noShowProbFor`, `rollInjury`, `resignationRisk`, `moraleBand` live | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/labor-system.ts:184; src/farmbench/engine/crew-morale.ts:6,13` | source-verified |

## Full trace

- **Handler.** `rollInjury` (src/farmbench/engine/labor-system.ts:184), injury gate (src/farmbench/engine/labor.ts:270). _[source-verified]_
- **Night caller.** Recovery only for survivors (src/farmbench/engine/labor-system.ts:845-871,1015+). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Injury gating is live; PPE profiles exist but are not consumed by a duty-specific gate.
