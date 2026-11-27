# Stage 1 — Identity, specialty definition and how the agent assigns it

**Stage verdict: Partially functional.** `stockperson` is a specialty assigned via `manage_workforce` to the worker seam; it has no `SPECIALTY_FOR_OPERATION` mapping, so operational effect is only through care tasks.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce exposed |
| Reachable | PASS | skill floor |
| Executed | PASS | seam write |
| Effective | HIGH | no WO mapping |
| Observable and recoverable | PASS | codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | care recheck |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.stockperson` = 'Stock handling and health', minSkill 0.5 | `engine/workforce.ts:30` | source-verified |
| Specialty assigned via `manage_workforce` to worker seam | `engine/workforce.ts:930` | source-verified |
| `SPECIALTY_FOR_OPERATION` has NO stockperson entry | `engine/scheduler/index.ts:234-263` | source-verified |
| `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear→stockperson | `engine/workforce.ts:105-118` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` specialty/roster. _[source-verified]_
- **Handler.** `setWorkerSpecialty` writes seam. _[source-verified]_
- **Engine mutation.** `workerSeams.specialty='stockperson'`. _[source-verified]_

## Consequence

The specialty is real but NOT consumed by `SPECIALTY_FOR_OPERATION`; care-task gating is the only operational effect (SP-01).
