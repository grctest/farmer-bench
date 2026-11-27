# Stage 3 — Availability, no-shows and reliability

Verdict: **Not functional** for the crew. `workerAvailable`, `noShowProbFor` and `reliabilityScoreFor` are live, but no flower cut consumes them, so a no-show cannot change whether a bloom-window cut happens.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower cut availability argument |
| Reachable | Fail | No flower work order |
| Executed | Fail | No availability check for a cut |
| Effective | Fail | No no-show consequence |
| Observable and recoverable | Fail | No who-is-available disclosure for a cut |
| Settled and durable | Fail | No reliability stamp on a cut |
| Repeatable and economical | Fail | No second bloom window to compare |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Availability is live | `src/farmbench/engine/labor.ts#workerAvailable:270` | Rested/skilled worker check | source-verified |
| No-show probability is live | `src/farmbench/engine/task-assignments.ts#noShowProbFor:422` | Seeded reliability for known tasks | source-verified |
| Reliability score is live | `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor:409` | Bounded 0..1 score | source-verified |
| Assignment specs are closed | `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS:55` | No flower cut kind | source-verified |
| Work-order activation queues unbound work | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:2066` | `activate_work_order` for known operations | source-verified |
| Design intent requires no-show effect | `lat.md/machinery-labor.md:59`, `lat.md/scheduler.md:39` | Reliability and carry-over documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower assignment action.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower availability check.
4. **Engine mutation.** `workerAvailable:270` runs for known work; no cut.
5. **Scheduler / Night caller.** `noShowProbFor:422` has no cut task.
6. **Persisted state + invariants.** No cut reliability stamp.
7. **Observation / alert.** No available-crew list for a cut.
8. **Ledger / NAV settlement.** No wage impact from a no-show cut.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-06 (High). Fix: bind `workerAvailable:270`, `noShowProbFor:422` and `reliabilityScoreFor:409` to the flower-cut work order; a no-show queues the cut with an actionable activation path and does not complete for free. See `findings-and-fixes.md`.
