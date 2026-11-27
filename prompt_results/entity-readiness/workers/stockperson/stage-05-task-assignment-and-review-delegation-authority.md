# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Partially functional.** Stock chores bind on the care-duty path with specialty gating; `verifyTask` reviews health-sensitive results; no specialty-specific work-order binding exists.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | delegation tools |
| Reachable | PASS | manager authority |
| Executed | PASS | care binding |
| Effective | PARTIAL | no WO specialty |
| Observable and recoverable | PASS | review |
| Settled and durable | PASS | rollback |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_OPERATION` has NO stockperson entry | `engine/scheduler/index.ts:234-263` | source-verified |
| `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear→stockperson | `engine/workforce.ts:105-118` | source-verified |
| `delegateWorkOrder` | `engine/delegation.ts:590` | source-verified |

## Full trace

- **Handler.** Care tasks gated; work orders use ordinary field floor. _[source-verified]_

## Consequence

A worker without the specialty cannot bind a health care task; no phantom health outcome on rejection.
