# Stage 9 — Field Worker Duties And Interactions With Crops Herds Machines And Stakeholders

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `soil_test`/crop tools once |
| Reachable | PASS | work order gate reachable |
| Executed | PASS | crop/soil state changes |
| Effective | PARTIAL | availableAt read-gate not pending flag |
| Observable/recoverable | PARTIAL | pending latency not a distinct field |
| Settled/durable | PASS | soil tests persist |
| Repeatable/economical | PARTIAL | season unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `VAGUE_HOURS_MULTIPLIER=1.5` lives in chore pricing, not capacity | `src/farmbench/engine/task-assignments.ts:190,918; src/farmbench/engine/scheduler/capacity.ts:202-207` | source-verified |
| Soil test writes pre-generated composites; `soilTestResultAvailable` gates read by `availableAt` (1–3 business days) | `src/farmbench/engine/soil-test.ts:389-435; src/farmbench/tools/registry/field-work.ts:863-949` | source-verified |
| Observation exposes `readiness.crew[].rampDaysRemaining` via `crewPayRampProjection`; soil reads filter to available | `src/farmbench/engine/observe-alerts.ts:2201-2212; src/farmbench/engine/observe.ts:2694-2702; src/farmbench/tools/registry/observe.ts:718` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `soil_test` (src/farmbench/tools/registry/field-work.ts:653-659) and crop work-order tools. _[source-verified]_
- **Handler.** Record written with `availableAt`; nitrate credit only when `soilTestResultAvailable` (src/farmbench/tools/registry/field-work.ts:863-908). _[source-verified]_
- **Observation / alert.** Crew ramp published (src/farmbench/engine/observe-alerts.ts:2201); available tests filtered (src/farmbench/tools/registry/observe.ts:718). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Field actions change crop/soil state; the soil-test latency is a read-gate, not a Night-resolved pending result (FW-06).
