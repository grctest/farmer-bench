# Stage 4 — Scheduling Capacity And Fatigue: The 14 Day Ramp

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | ramp constants live (src/farmbench/engine/labour-ramp.ts) |
| Reachable | PASS | capacity derives from persisted hire stamps |
| Executed | PASS | 1.25× reciprocal applied |
| Effective | PARTIAL | 1.5× not consumed by capacity |
| Observable/recoverable | PASS | rampDaysRemaining observable |
| Settled/durable | PASS | stamps persist across ticks |
| Repeatable/economical | PARTIAL | shortfall under vague plan unpriced |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `ONBOARDING_RAMP_DAYS=14`, `ONBOARDING_HOURS_MULTIPLIER=1.25`, +2 in peak phases; skipped at skill>=0.8 | `src/farmbench/engine/labour-ramp.ts:5,20-30,54-95` | source-verified |
| `VAGUE_HOURS_MULTIPLIER=1.5` lives in chore pricing, not capacity | `src/farmbench/engine/task-assignments.ts:190,918; src/farmbench/engine/scheduler/capacity.ts:202-207` | source-verified |
| Fatigue `5*max(0,hours-8)` clamped [0,100] | `src/farmbench/engine/labor.ts:104-108,123-125` | source-verified |
| Observation exposes `readiness.crew[].rampDaysRemaining` via `crewPayRampProjection`; soil reads filter to available | `src/farmbench/engine/observe-alerts.ts:2201-2212; src/farmbench/engine/observe.ts:2694-2702; src/farmbench/tools/registry/observe.ts:718` | source-verified |

## Full trace

- **Public tool + schema.** `set_worker_schedule` (src/farmbench/tools/registry/labor.ts:950) and duty tools. _[source-verified]_
- **Engine mutation.** `onboardingHoursFactorForWorker` (src/farmbench/engine/labour-ramp.ts:87-95); capacity reciprocal (src/farmbench/engine/scheduler/capacity.ts:202-207). _[source-verified]_
- **Scheduler / Night caller.** Night −12 recovery conditional (src/farmbench/engine/labor-system.ts:1015-1035). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

14-day ramp, 1.25× and the +2 peak-day extension are live; 1.5× capacity shortfall (FW-02) and conditional recovery (FW-04) remain.
