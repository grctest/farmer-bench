# Stage 2 — Best and worst assignment and working conditions

**Stage verdict: Partially functional.** Health chores gate on specialty and skill; missed quarantine/movement checks are not backed by a named work-order operation.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | assign exposed |
| Reachable | PASS | care gates |
| Executed | PASS | binding |
| Effective | PARTIAL | partial WO coverage |
| Observable and recoverable | PASS | codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear→stockperson | `engine/workforce.ts:105-118` | source-verified |
| `night_check`/`lambing_watch` night premium + unattended-loss cover | `engine/task-assignments.ts:55-75,249` | source-verified |
| `careTaskBlocker` gates skill/specialty/availability | `engine/workforce.ts:226` | source-verified |

## Full trace

- **Handler.** `careTaskBlocker` returns `SPECIALTY_REQUIRED`. _[source-verified]_

## Consequence

Sub-specialty assignments are refused on the duty path; quarantine/movement are documented but not a mapped operation.
