# Stage 2 — Best and worst working conditions and assignment

**Stage verdict: Partially functional.** Assignment reads worker state and certs, but weather/neighbour sensitivity are not all consumed as hard binding gates at the spray tool.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools exposed |
| Reachable | PASS | cert gates |
| Executed | PASS | binding |
| Effective | PARTIAL | conditions partial |
| Observable and recoverable | PARTIAL | observations partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` and spray branch | `engine/scheduler/index.ts:178,184,338,372` | source-verified |
| Earned certs can substitute for the seam specialty | `engine/scheduler/index.ts:332-340` | source-verified |
| `TASK_KIND_SPECS.spray` requires both certs | `engine/task-assignments.ts:103-110` | source-verified |
| `get_drift_risk` read tool | `tools/registry/community.ts:1629` | source-verified |

## Full trace

- **Public tool + schema.** Spray work-order and drift-risk read tools. _[source-verified]_
- **Handler.** `operatorQualifiedForOperation` rechecks certs/skill. _[source-verified]_

## Consequence

Bad conditions are partly advisory; see SH-03.
