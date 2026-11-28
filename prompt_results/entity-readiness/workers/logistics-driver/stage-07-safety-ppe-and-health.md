# Stage 7 — Safety Ppe And Health

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools once |
| Reachable | PASS | injured gated |
| Executed | PASS | rollInjury live |
| Effective | PASS | weight gates enforced |
| Observable/recoverable | PASS | specific codes |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| 25-short-ton payload, 15,000 lb Feb–Apr axle, 80,000 lb GVW via `haulComplianceVerdict`/`axleLimitLb` | `src/farmbench/engine/scheduler/index.ts:396-470; src/farmbench/engine/crop-haul.ts:80-116; src/farmbench/engine/elevator.ts:29-37` | source-verified |
| Fatigue `5*max(0,h-8)`, `workerAvailable`, conditional Night −12 | `src/farmbench/engine/labor.ts:104-108,270-277; src/farmbench/engine/labor-system.ts:1015-1035` | source-verified |
| `noShowProbFor`, `rollInjury`, `resignationRisk`, `moraleBand` | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/labor-system.ts:184; src/farmbench/engine/crew-morale.ts:6,13` | source-verified |

## Full trace

- **Handler.** `rollInjury` (src/farmbench/engine/labor-system.ts:184); payload/GVW/axle gates (src/farmbench/engine/scheduler/index.ts:433-470). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Safety gates are enforced in the load path with specific codes, not merely displayed.
