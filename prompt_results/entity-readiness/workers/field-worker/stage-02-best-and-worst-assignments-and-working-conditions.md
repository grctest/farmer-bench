# Stage 2 — Best And Worst Assignments And Working Conditions

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `assign_task`/chore tools once |
| Reachable | PASS | skill floor reachable |
| Executed | PASS | Handler normalizes and binds |
| Effective | PARTIAL | 1.5× vague not in capacity |
| Observable/recoverable | PASS | No-show/fatigue observable |
| Settled/durable | PASS | Hours/fatigue persist |
| Repeatable/economical | PARTIAL | Vague-ramp shortfall not modelled in capacity |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `FIELD_WORK_MIN_SKILL=0.5` shared by scheduler and chore gating | `src/farmbench/engine/labour-ramp.ts:13; src/farmbench/engine/scheduler/index.ts:231,328` | source-verified |
| `ONBOARDING_RAMP_DAYS=14`, `ONBOARDING_HOURS_MULTIPLIER=1.25`, +2 in peak phases; skipped at skill>=0.8 | `src/farmbench/engine/labour-ramp.ts:5,20-30,54-95` | source-verified |
| `VAGUE_HOURS_MULTIPLIER=1.5` lives in chore pricing, not capacity | `src/farmbench/engine/task-assignments.ts:190,918; src/farmbench/engine/scheduler/capacity.ts:202-207` | source-verified |
| Fatigue `5*max(0,hours-8)` clamped [0,100] | `src/farmbench/engine/labor.ts:104-108,123-125` | source-verified |

## Full trace

- **Public tool + schema.** `assign_task` (src/farmbench/tools/registry/labor.ts:1081) and field chore tools; skill floor `FIELD_WORK_MIN_SKILL` (src/farmbench/engine/labour-ramp.ts:13). _[source-verified]_
- **Registration / availability.** Spread once into ordered tools; no placeholder/shadow entry; availability predicate is state-derived, not caller-forged. _[source-verified]_
- **Engine mutation.** Hours and fatigue via `updateWorkerDay` (src/farmbench/engine/labor.ts:112-131); vague hours via `src/farmbench/engine/task-assignments.ts:918`. _[source-verified]_
- **Scheduler / Night caller.** Capacity uses 1/onboardingFactor only (src/farmbench/engine/scheduler/capacity.ts:202-207). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Best/worst conditions are partly modelled; the 1.5× vague-instruction multiplier is priced but not budgeted by crew capacity (FW-02).
