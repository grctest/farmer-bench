# Stage 1 - Orientation

Does the agent see the night-pass order, delegation review state and payroll inputs?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `get_delegation_status`, `get_task_queue`, `get_upcoming_obligations`, payroll observations. |
| Registration/availability | Delegation tools registered (`src/farmbench/tools/registry/delegation.ts:136`, `330`); obligation wall in `lat.md/finance.md#Obligations, tax, and bankruptcy`. |
| Handler | `delegationView` powers both status and task queue from one source (`lat.md/scheduler.md#Supervisor hierarchy`). |
| Engine mutation | Read-only. |
| Scheduler/Night caller | Reads the same task/payroll state the Night passes mutate. |
| Persisted state/invariants | Reads `taskAssignments`, worker review state, `wagesPayableCents`, payroll due stamps. |
| Observation/alert | Critical-unreviewed backlog alert: `${criticalUnreviewed.length} critical delegated task(s) unreviewed; call get_task_queue and verify_task before Night` (`src/farmbench/engine/observe-views.ts:3342-3353`). Payroll notice `PAYROLL_NOW` (`src/farmbench/engine/labor-system.ts:1059-1071`). |
| Ledger/NAV | Obligation readout only. |
| Source symbol | `src/farmbench/engine/observe-views.ts#reviewBacklogAlert`; `src/farmbench/tools/registry/delegation.ts`. |
| Evidence class | source-verified. |

## Trace

Review state and payroll inputs are visible: the agent sees critical unreviewed tasks, the task queue, wages payable and upcoming obligations. What is **not** exposed is the Night-pass order itself - the sequence lives in `runNightDomainPasses` and `createFinanceSystem`, not in any tool readout. An agent cannot inspect why a particular pass ran before another. That is finding F16-5 (Low).

This stage is partially functional.
