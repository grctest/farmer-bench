# Stage 4 — Scheduling, capacity and duties

**Stage verdict: Partially functional.** Standing duties and capacity are real; night-work exposure adds fatigue; BCS/FEC/footbath/quarantine are documented but not all implemented as distinct state writes.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | roster exposed |
| Reachable | PASS | skill gate |
| Executed | PASS | duty persisted |
| Effective | PARTIAL | partial diagnostics |
| Observable and recoverable | PARTIAL | alerts partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `night_check`/`lambing_watch` night premium + unattended-loss cover | `engine/task-assignments.ts:55-75,249` | source-verified |
| Bedding staleness >7d and care ledger real | `engine/care.ts:331-345` | source-verified |
| `capacityResourcesForState` | `engine/scheduler/capacity.ts:194` | source-verified |

## Full trace

- **Handler.** `setStandingDuty` writes duties. _[source-verified]_

## Consequence

Duty/care mechanics real; the full diagnostic list is not all backed by dedicated operations (SP-02).
