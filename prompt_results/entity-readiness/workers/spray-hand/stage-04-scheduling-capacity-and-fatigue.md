# Stage 4 — Scheduling, capacity and fatigue

**Stage verdict: Partially functional.** Standing spray duties are real and capacity budgets hours; night −12 recovery is conditional and a rostered spray hand cannot double-book.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | spray_duty exposed |
| Reachable | PASS | workerAvailable |
| Executed | PASS | binding |
| Effective | PARTIAL | conditional recovery |
| Observable and recoverable | PASS | alerts |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `setSprayStandingDuty` | `engine/workforce.ts:372` | source-verified |
| `workerCommittedToSprayDuty` | `engine/scheduler/index.ts` | source-verified |
| `dailyLaborCycle`/night recovery | `engine/labor-system.ts:134,1015` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` spray_duty. _[source-verified]_
- **Handler.** `workerAvailable` respects duty/hours/fatigue. _[source-verified]_

## Consequence

Over-capacity requests queue; recovery caveat recorded in SH-04.
