# Stage 2 — Best Best And Worst Assignments And Working Conditions

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools once |
| Reachable | PASS | specialty gates reachable |
| Executed | PASS | care tasks bind |
| Effective | PARTIAL | night-work exposure debits not pre-bind |
| Observable/recoverable | PASS | status observable |
| Settled/durable | PASS | state persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_CARE_TASK` gates vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `src/farmbench/engine/workforce.ts:104-119` | source-verified |
| `SKILL_REQUIRED_FOR_CARE_TASK` vaccinate/deworm/foot_trim/shear/vet=0.5; general care=0.3 | `src/farmbench/engine/workforce.ts:91-102` | source-verified |
| `night_work` exposure adds +5/night chore; recovery −12 conditional | `src/farmbench/engine/labor-system.ts:109-110,1015-1035` | source-verified |
| Fatigue `5*max(0,hours-8)`; `workerAvailable` gate | `src/farmbench/engine/labor.ts:104-108,270-277` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce`, duty tools (src/farmbench/tools/registry/workforce.ts). _[source-verified]_
- **Engine mutation.** `SPECIALTY_FOR_CARE_TASK` and skill floors (src/farmbench/engine/workforce.ts:91-119); bedding welfare (src/farmbench/engine/care.ts:219,274,326,337). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Specialty/skill gating and stale-bedding welfare are real; night-work exposure is charged at Night (LW-03).
