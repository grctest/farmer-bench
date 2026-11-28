# Stage 4 — Scheduling Capacity And Fatigue

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | scheduling tools once |
| Reachable | PASS | duty gate reachable |
| Executed | PASS | daily cap enforced |
| Effective | PARTIAL | contractor fallback partly |
| Observable/recoverable | PASS | fatigue observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `operatorQualifiedForOperation` checks specialty, 0.6 floor, fatigue/injury, daily shift cap, spend authority | `src/farmbench/engine/scheduler/index.ts:270-393` | source-verified |
| Cold-start risk, lay-up, trafficability and 5 L reserve live | `src/farmbench/engine/machinery.ts:1186-1346; src/farmbench/engine/scheduler/index.ts` | source-verified |
| `noShowProbFor`/`reliabilityScoreFor`/`ORG_OWNER_ID` wired | `src/farmbench/engine/task-assignments.ts:409,422; src/farmbench/engine/delegation.ts:30` | source-verified |

## Full trace

- **Handler.** Daily shift cap (src/farmbench/engine/scheduler/index.ts:318-322); `noShowProbFor`/`heatInjuryFactor`. _[source-verified]_
- **Night caller.** Recovery conditional (src/farmbench/engine/labor-system.ts:1015+). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

One operator cannot drive two machines; over-capacity routes to contractors partly.
