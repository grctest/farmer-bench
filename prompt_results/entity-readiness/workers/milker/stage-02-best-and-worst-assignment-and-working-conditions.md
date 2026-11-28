# Stage 2 — Best And Worst Assignment And Working Conditions

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce once |
| Reachable | PASS | 0.5 floor enforced |
| Executed | PASS | binding gates |
| Effective | PARTIAL | no dedicated rested-milker readout |
| Observable/recoverable | PASS | skill/fatigue observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.milker` label 'Milking and parlor care', minSkill 0.5 | `src/farmbench/engine/workforce.ts:30` | source-verified |
| Underlying worker fatigue/pay/injury via `updateWorkerDay`/`rollInjury`/`settleWorkerPay` | `src/farmbench/engine/labor.ts:112,169; src/farmbench/engine/labor-system.ts:184` | source-verified |
| Milker skill floor gates milking binding at 0.5 | `src/farmbench/engine/scheduler/index.ts:253,357-360` | source-verified |

## Full trace

- **Handler.** Skill floor at assignment and binding (src/farmbench/engine/scheduler/index.ts:357-360). _[source-verified]_
- **Engine mutation.** `updateWorkerDay` fatigue (src/farmbench/engine/labor.ts:112-131). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Skill floor and fatigue are live; a consolidated parlour-crew readiness view is missing (MK-02).
