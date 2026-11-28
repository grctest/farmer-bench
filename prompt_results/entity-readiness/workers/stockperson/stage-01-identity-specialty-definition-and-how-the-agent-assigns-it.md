# Stage 1 — Identity Specialty Definition And How The Agent Assigns It

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce once |
| Reachable | PASS | 0.5 floor |
| Executed | PASS | assign writes seam |
| Effective | PARTIAL | no SPECIALTY_FOR_OPERATION entry |
| Observable/recoverable | PASS | specialty observable |
| Settled/durable | PASS | seam persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.stockperson` label 'Stock handling and health', minSkill 0.5 | `src/farmbench/engine/workforce.ts:31` | source-verified |
| Specialty assigned via `manage_workforce`, persisted on `workerSeams[].specialty` | `src/farmbench/engine/workforce.ts:930-950` | source-verified |
| `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `src/farmbench/engine/workforce.ts:104-119` | source-verified |
| `stockperson` has NO `SPECIALTY_FOR_OPERATION` entry — work orders do not require it | `src/farmbench/engine/scheduler/index.ts:234-254` | source-verified |
| Performance/coaching/autonomy tools once | `src/farmbench/tools/registry/labor-performance.ts:23,51,69,111` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** `assignSpecialty` 0.5 floor → seam (src/farmbench/engine/workforce.ts:930-950). _[source-verified]_
- **Scheduler.** No `src/farmbench/engine/scheduler/index.ts:234-254` entry for stockperson (SP-01). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

`stockperson` is a specialty, not a role; work-order mapping absent but care-task mapping present (SP-01).
