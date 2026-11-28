# Stage 1 — Identity Specialty Definition And How The Agent Assigns It

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce once |
| Reachable | PASS | skill floor reachable |
| Executed | PASS | assign writes seam |
| Effective | PASS | milking mapped to milker |
| Observable/recoverable | PASS | specialty observable |
| Settled/durable | PASS | seam persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.milker` label 'Milking and parlor care', minSkill 0.5 | `src/farmbench/engine/workforce.ts:30` | source-verified |
| Specialty assigned via `manage_workforce`, persisted on `workerSeams[].specialty` | `src/farmbench/engine/workforce.ts:930-950` | source-verified |
| `SPECIALTY_FOR_OPERATION.milking='milker'` — now present (recently fixed) | `src/farmbench/engine/scheduler/index.ts:253` | source-verified |
| Performance/coaching/autonomy tools once | `src/farmbench/tools/registry/labor-performance.ts:23,51,69,111` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** `assignSpecialty` checks 0.5 floor and writes seam (src/farmbench/engine/workforce.ts:930-950). _[source-verified]_
- **Scheduler.** `SPECIALTY_FOR_OPERATION.milking` (src/farmbench/engine/scheduler/index.ts:253) — prior missing mapping now fixed. _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

`milker` is a specialty, not a role; `milking` operations now bind to it (recently fixed).
