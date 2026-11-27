# Stage 2 — Best and worst assignments and working conditions

**Stage verdict: Partially functional.** Standing-duty and night chores gate on skill/specialty and stale bedding is a real welfare debit; night-work fatigue adds rather than recovers.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | assign_task exposed |
| Reachable | PASS | target validation |
| Executed | PASS | TASK_KIND_SPECS binding |
| Effective | PASS | real welfare debit |
| Observable and recoverable | PASS | status codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `setStandingDuty` gates skill and specialty via `careTaskBlocker` | `src/farmbench/engine/workforce.ts:226-354` | source-verified |
| `milker`/`stockperson` minSkill 0.5; `SPECIALTY_FOR_CARE_TASK` gates health chores | `src/farmbench/engine/workforce.ts:29-34,105-118` | source-verified |
| Bedding older than 7 days penalised (`BEDDING_DRY_DAYS`) | `src/farmbench/engine/care.ts:331-345` | source-verified |
| `night_check`/`lambing_watch` carry night premium 1.25 and minSkill 0.3/0.6 | `src/farmbench/engine/task-assignments.ts:55-75` | source-verified |

## Full trace

- **Public tool + schema.** `assign_task` and `manage_workforce` action `roster`. _[source-verified]_
- **Handler.** `setStandingDuty` calls `careTaskBlocker` for every assignee. _[source-verified]_
- **Engine mutation.** Writes `standingDuties` / `taskAssignments` / care ledger. _[source-verified]_
- **Scheduler / Night.** `careTaskBlocker` rechecks skill/specialty/availability. _[source-verified]_
- **Observation.** `gaps` action lists overdue duties. _[source-verified]_
- **Ledger / NAV.** Care expenses posted via `pay` helper. _[source-verified]_

## Consequence

Stale bedding and night work have measurable consequences; see LW-03.
