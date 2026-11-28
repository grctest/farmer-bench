# Stage 2 — Best And Worst Assignment And Working Conditions

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | duty tools once |
| Reachable | PASS | care gate reachable |
| Executed | PASS | care binds |
| Effective | PARTIAL | missed check partly visible |
| Observable/recoverable | PASS | skill/fatigue observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `src/farmbench/engine/workforce.ts:104-119` | source-verified |
| `stockperson` has NO `SPECIALTY_FOR_OPERATION` entry — work orders do not require it | `src/farmbench/engine/scheduler/index.ts:234-254` | source-verified |
| `CARE_TASKS`/`recordCareTask` persist chores; `daysSinceVet`/`daysSinceInspection`/`daysSinceShear` | `src/farmbench/engine/care.ts:19,231,236,262,368` | source-verified |
| Fatigue/pay/injury on underlying worker | `src/farmbench/engine/labor.ts:112,169; src/farmbench/engine/labor-system.ts:184` | source-verified |

## Full trace

- **Handler.** `SPECIALTY_FOR_CARE_TASK` 0.5 floor (src/farmbench/engine/workforce.ts:104-119). _[source-verified]_
- **Engine mutation.** `updateWorkerDay` fatigue (src/farmbench/engine/labor.ts:112). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Health-sensitive chores require stockperson; plain work orders do not (SP-01).
