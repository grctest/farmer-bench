# Stage 11 — Observation, status and the next enabling tool

Status surfaces disclose the field worker's role, skill, ramp/onboarding status, fatigue, hours, band wage, no-show risk and blocked work, and `soil_test` returns the pending result's `availableAt` and `turnaroundBusinessDays` so the agent can plan around the latency.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Workforce status | `manage_workforce`/workforce read path (`tools/registry/workforce.ts:37+`) and the labour observation block (`observe.ts`) |
| Hours/capacity | `get_action_capacity` (`tools/registry/scheduler.ts:192-300`) |
| Exposure | `get_worker_exposure` (`tools/registry/labor.ts:2098-2140`) |
| Performance | `get_worker_performance` (`labor-performance.ts:111-160`) |
| Soil-test latency | `turnaroundBusinessDays`, `availableAt`, `resultAvailable` (`field-work.ts:1352-1362`) |
| Ramp readout | `onboardingHoursFactorForWorker`/`onboardingRampDaysRemaining` (`labour-ramp.ts:53-95`) consumed by capacity and status |
| No-show risk | `noShowProbFor` (`task-assignments.ts:439-446`) |
| Enabling tools | `rest_worker`, `set_worker_schedule`, `hire_worker`, `train_worker` in rejection data |
| Alerts | `WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_QUIT`, `PAYROLL_NOW` |

## Trace

- Public action: status reads; `soil_test`.
- Handler: observe view; workforce; field work.
- Engine mutation: none for reads.
- Scheduler/Night: notices.
- Persisted state/invariants: worker seams, soil tests.
- Observation/alert: fields above.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

- **FW-01 (Medium, shared with stage 10):** the soil-test rejection's enabling tool is inverted.

## Verdict

**Fully functional** apart from FW-01.
