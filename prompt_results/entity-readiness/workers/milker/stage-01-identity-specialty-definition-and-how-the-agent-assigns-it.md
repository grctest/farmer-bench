# Stage 1 — Identity, specialty definition and how the agent assigns it

**Stage verdict: Partially functional.** `milker` is a specialty (not a role string) assigned via `manage_workforce`; it persists on the worker seam, not on `WorkerState` as the prompt states.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce exposed |
| Reachable | PASS | skill floor |
| Executed | PASS | seam write |
| Effective | PARTIAL | not on WorkerState |
| Observable and recoverable | PASS | status read |
| Settled and durable | PASS | persist |
| Repeatable and economical | PARTIAL | catalog recheck |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.milker` = 'Milking and parlor care', minSkill 0.5 | `engine/workforce.ts:29` | source-verified |
| Specialty assigned through `manage_workforce` to `workerSeams.specialty` | `tools/registry/workforce.ts:33; engine/workforce.ts:930` | source-verified |
| `SPECIALTY_FOR_OPERATION` maps `milking`→`milker` | `engine/scheduler/index.ts:234-263` | source-verified |
| `operatorQualifiedForOperation` requires exact specialty+skill floor | `engine/scheduler/index.ts:328-355` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` action `specialty`/`hire` with optional `specialty`. _[source-verified]_
- **Handler.** `setWorkerSpecialty` checks skill ≥ 0.5 and writes seam. _[source-verified]_
- **Engine mutation.** `workerSeams.specialty='milker'`; no `milker` WorkerState role created. _[source-verified]_

## Consequence

Assignment is live and effective; the persistence location is documentation drift (MK-01).
