# Stage 11 — Observation and recovery

The agent can see owner hours, workload band, span usage and worker availability, and every rejection names a recovery tool. The owner has no injury/illness notices because those states are not modelled.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Owner observation | `observe.ts:3944-3957` (`ownerStatusPayload` + `ownerHoursForState` + direct reports) | source-verified |
| Labour observation | worker list, availability, payroll counters (`observe.ts` labour block) | source-verified |
| Hours tools | `get_action_capacity` (`tools/registry/scheduler.ts:192-300`); `get_worker_exposure` (`tools/registry/labor.ts:2098-2140`) | source-verified |
| Org visibility | `get_org_chart` (`tools/registry/delegation.ts:120-135`), `get_delegation_status` (`330-374`) | source-verified |
| Wellbeing notice | `WELLBEING_STATUS` notice at Night (`labor-system.ts:443-455`) | source-verified |
| Hire/absence notices | `WORKER_INJURY`, `WORKER_QUIT`, comp claims, `PAYROLL_NOW` (`labor-system.ts:1080-1125`) | source-verified |
| Recovery hints | `end_day` (hours cap), `rest_worker` (fatigue/injury), `set_worker_schedule` (manager exhausted), `manage_workforce` (no operator), `verify_task` (withheld pay) (`registry-work-order-activation.ts:279-320`; `delegation.ts:102-112`) | source-verified |

## Trace

- Public action: `get_status`, `get_action_capacity`, `get_worker_exposure`, `get_org_chart`,
  `get_delegation_status`.
- Handler: observe view and labour/scheduler tools.
- Engine mutation: none (read path).
- Scheduler/Night: notices written by the Night pass.
- Persisted state/invariants: `notices` (bounded), `wellbeing`.
- Observation/alert: owner block, bands, notices, deadlines.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

None beyond OWN-01: because the owner is not a `WorkerState`, no injury/time-off/availability fields
exist for it, which matches the out-of-scope rule for owner health.

## Verdict

**Fully functional.**
