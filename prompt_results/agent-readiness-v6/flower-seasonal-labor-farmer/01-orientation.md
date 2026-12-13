# Stage 1 - Orientation

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Hire market read | source-verified | `src/farmbench/engine/labour-management.ts#hireMarketPoolSize`, `#hireSurgeMultiplier`, `#hiringCostCents`; labor registry `get_hire_market` | Candidate depth, peak cost, ask |
| Org chart read | source-verified | `src/farmbench/engine/delegation.ts#orgChart`; `get_org_chart` tool | Registered |
| Worker exposure read | source-verified | `src/farmbench/engine/labour-compliance.ts#ppeStatus`; safety status tool | Registered |
| Worker performance read | source-verified | `src/farmbench/engine/worker-performance.ts#performanceScore`; `get_worker_performance` | Registered |
| Action capacity read | source-verified | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `get_action_capacity` | Same authority as dispatch |
| Observation read | source-verified | `src/farmbench/engine/observe.ts#buildObservation` | Aggregates alerts |
| Next enabling tool | source-visible | observation alerts and tool rejections | Named |

## Trace

- Public tool/action + schema: `get_hire_market`, `get_org_chart`, `get_worker_exposure`-family reads, `get_worker_performance`, `get_action_capacity`, `get_observation`.
- Registration/availability: labor/observe groups; phase `'*'` reads.
- Handler: read-only projections. Engine mutation: none.
- Scheduler/Night: n/a. Persisted state: workers, capacity, PPE.
- Observation/alert: `buildObservation`. Ledger/NAV: none. Repeatability: idempotent.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: read-only. Effective: yes. Observable: yes. Settled: n/a. Repeatable: yes.

Stage verdict: fully functional (source-verified).
