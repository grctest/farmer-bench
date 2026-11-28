# Stage 3 — Skills Certifications And Training

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `manage_workforce`/`trainWorker` exposed |
| Reachable | PASS | skill>=0.8 clears ramp |
| Executed | PASS | train persists +0.1 skill |
| Effective | PARTIAL | No field specialty/cert gate |
| Observable/recoverable | PASS | Skill/ramp observable |
| Settled/durable | PASS | Skill gain persists |
| Repeatable/economical | PARTIAL | Field work needs skill only |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `FIELD_WORK_MIN_SKILL=0.5` shared by scheduler and chore gating | `src/farmbench/engine/labour-ramp.ts:13; src/farmbench/engine/scheduler/index.ts:231,328` | source-verified |
| `ONBOARDING_RAMP_DAYS=14`, `ONBOARDING_HOURS_MULTIPLIER=1.25`, +2 in peak phases; skipped at skill>=0.8 | `src/farmbench/engine/labour-ramp.ts:5,20-30,54-95` | source-verified |
| One registry entry per hire/payroll/performance/workforce tool | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` (src/farmbench/tools/registry/workforce.ts:33-37); `trainWorker` (src/farmbench/engine/labour-management.ts:514). _[source-verified]_
- **Handler.** Specialty assignment checks `WORKER_SPECIALTIES[].minSkill` and writes `src/farmbench/engine/workforce.ts:930-950`. _[source-verified]_
- **Engine mutation.** Training skill gain/cost persisted (src/farmbench/engine/labour-management.ts:514+); `workerSkillFactor` (src/farmbench/engine/workforce.ts:1114). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Skill floor and paid training are live; no field chore consumes a specialty or certification (FW-03).
