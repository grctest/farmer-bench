# Stage 2 — Best and worst assignment and working conditions

**Stage verdict: Partially functional.** A sub-0.5 worker or an unassigned specialty blocks a milking operation with `SPECIALTY_REQUIRED`; fatigue tracks on the underlying worker.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | recheck exposed |
| Reachable | PASS | skill gate |
| Executed | PASS | binding |
| Effective | PASS | real block |
| Observable and recoverable | PASS | codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION` maps `milking`→`milker` | `engine/scheduler/index.ts:234-263` | source-verified |
| `operatorQualifiedForOperation` requires exact specialty+skill floor | `engine/scheduler/index.ts:328-355` | source-verified |
| `workerAvailable` gates fatigue/injury | `engine/labor.ts:270` | source-verified |

## Full trace

- **Handler.** `operatorQualifiedForOperation` checks specialty and min skill. _[source-verified]_
- **Observation.** `manage_workforce` status returns skill and specialty. _[source-verified]_

## Consequence

Missing specialty blocks parlour work specifically rather than silently defaulting.
